const express = require('express')
const path = require('node:path')

const app = express()
const buildDirectory = path.join(__dirname, 'build')
const port = process.env.PORT || 3000

app.use(express.static(buildDirectory))

app.listen(port, () => {
  console.log(`Weather station frontend listening on port ${port}`)
})
