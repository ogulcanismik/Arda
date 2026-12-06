const PREFIX = `
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX schema: <http://schema.org/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
`
const q = `${PREFIX}
SELECT ?person ?name ?birth ?death ?role ?placeLabel ?coord WHERE {
  VALUES ?name {
    "Fyodor Dostoevsky"@en
    "Victor Hugo"@en
    "Sabahattin Ali"@en
    "Vincent van Gogh"@en
    "Friedrich Nietzsche"@en
    "Ludwig van Beethoven"@en
  }
  ?article schema:about ?person ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?name .
  OPTIONAL { ?person wdt:P569 ?birth }
  OPTIONAL { ?person wdt:P570 ?death }
  OPTIONAL {
    { ?person wdt:P19 ?place . BIND("birth" AS ?role) }
    UNION
    { ?person wdt:P551 ?place . BIND("residence" AS ?role) }
    ?place wdt:P625 ?coord .
    OPTIONAL { ?place rdfs:label ?placeLabel . FILTER(LANG(?placeLabel) = "en") }
  }
}`
const response = await fetch('https://qlever.cs.uni-freiburg.de/api/wikidata', {
  method: 'POST',
  headers: {
    Accept: 'application/sparql-results+json',
    'Content-Type': 'application/sparql-query',
    'User-Agent': 'ArdaDatasetBuilder/1.0 (local educational static dataset)',
  },
  body: q,
})
const text = await response.text()
console.log(response.status, text.length)
const rows = JSON.parse(text).results.bindings
console.log('rows', rows.length)
console.log(JSON.stringify(rows.slice(0, 4), null, 2))
const names = [...new Set(rows.map((row) => row.name.value))]
console.log('names', names)
