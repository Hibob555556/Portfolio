import httpServer from 'http-server'
export default async function setup() {
  const server=httpServer.createServer({root:'.',cache:-1,showDir:false})
  await new Promise((resolve,reject)=>{
    server.server.once('error',reject)
    server.listen(Number(process.env.TEST_PORT || 8080),'127.0.0.1',resolve)
  })
  return ()=>server.close()
}
