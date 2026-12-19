module.exports = {ci:{
  collect:{
     ...(process.env.LIVE ? {} : {staticDistDir:'.'}),
    url:process.env.LIVE ? ['https://www.caydenlunt.com/','https://www.caydenlunt.com/blog/'] : ['http://127.0.0.1:8080/','http://127.0.0.1:8080/blog/'],
    numberOfRuns:2,
    settings:{chromeFlags:'--headless'}
  },
  assert:{assertions:{
    'categories:performance':['error',{minScore:0.9}],
    'categories:accessibility':['error',{minScore:0.95}],
    'cumulative-layout-shift':['error',{maxNumericValue:0.1}],
    'total-byte-weight':['error',{maxNumericValue:1200000}]
  }},
  upload:{target:'filesystem',outputDir:'.lighthouseci/reports'}
}}
