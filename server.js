require('dotenv').config(); 

const http = require('http');
const app = require('./index');

const server = http.createServer(app);

const PORT = process.env.PORT || 8080;

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});