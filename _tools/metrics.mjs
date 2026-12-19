import fs from 'node:fs'
import path from 'node:path'
const dir='.lighthouseci/reports/'
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json'))
const rows = ['| Page | Performance | Accessibility | LCP (ms) | CLS | KiB |','|---|---:|---:|---:|---:|---:|']
for(const run of manifest.filter(entry=>entry.isRepresentativeRun)){
  const {audits}=JSON.parse(fs.readFileSync(dir+path.basename(run.jsonPath)))
  const values=[new URL(run.url).pathname,100*run.summary.performance,100*run.summary.accessibility,
    Math.round(audits['largest-contentful-paint'].numericValue),audits['cumulative-layout-shift'].numericValue.toFixed(3),
    Math.round(audits['total-byte-weight'].numericValue/1024)]
  rows.push('| '+values.join(' | ')+' |')
}
if(rows.length!==4) throw Error('Expected a representative run for each URL')
const table=rows.join('\n')+'\n'
console.log(table)
fs.writeFileSync(dir+'metrics.md',table)
if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,table)
