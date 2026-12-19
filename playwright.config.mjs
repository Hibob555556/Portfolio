import {defineConfig} from '@playwright/test'

const coverage = process.env.COVERAGE === '1'
const engines = process.env.BROWSER ? [process.env.BROWSER] : ['chromium','firefox','webkit']
export default defineConfig({
  testDir:'_tests', outputDir:process.env.TEST_OUTPUT || 'test-results', workers:2, forbidOnly:!!process.env.CI,
  reporter:[
    ['list'],['html',{open:'never',outputFolder:process.env.TEST_REPORT || 'playwright-report'}],
    ...(coverage ? [['monocart-reporter',{
      outputFile:'coverage/index.html',
      coverage:{entryFilter:entry=>entry.url.includes('/scripts/'),reports:['v8','console-summary','json-summary']}
    }]] : [])
  ],
  globalSetup:'./_tests/server.mjs',
  use:{baseURL:'http://127.0.0.1:'+(process.env.TEST_PORT || 8080),trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects:engines.flatMap(browserName=>[
    {name:browserName+'-desktop',use:{browserName}},
    {name:browserName+'-mobile',use:{browserName,viewport:{width:375,height:812},hasTouch:true}}
  ])
})
