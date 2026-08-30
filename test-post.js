const http = require('http');

const data = JSON.stringify({
    title: "Test Book",
    author: "Author",
    publisher: "Pub",
    isbn: "978-986-123-456-7",
    publish_date: null,
    publish_place: "",
    language: "",
    edition: "",
    binding: "",
    rating: "",
    status: "",
    types: [],
    image_url: "",
    description: "",
    alt_titles: [],
    series_name: "",
    series_comment: ""
});

const req = http.request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/books',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
        // Since we don't have a valid cookie, it will return 403 Forbidden
        // but let's see if we can get around it, or just read the DB
    }
}, res => {
    let body = '';
    res.on('data', d => body += d);
    res.on('end', () => console.log(res.statusCode, body));
});

req.write(data);
req.end();
