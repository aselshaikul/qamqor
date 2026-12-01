import assert from'node:assert/strict';import{parseVideoURL}from'./web/video-url.mjs';
assert.equal(parseVideoURL(' https://media.example.org/cartoon.mp4 '),'https://media.example.org/cartoon.mp4');
assert.equal(parseVideoURL('https://cdn.example.org/film.WEBM?token=abc#x'),'https://cdn.example.org/film.WEBM?token=abc');
for(const url of ['javascript:alert(1)','http://media.example.org/film.mp4','https://user:password@example.org/film.mp4','https://127.0.0.1/film.mp4','https://localhost/film.mp4','https://host.internal/film.mp4','https://example.org/page.html'])assert.throws(()=>parseVideoURL(url));
assert.throws(()=>parseVideoURL('https://www.youtube.com/watch?v=test'),/YouTube/);
assert.throws(()=>parseVideoURL('https://youtu.be/test'),/YouTube/);
console.log('11 internet-video URL checks passed');
