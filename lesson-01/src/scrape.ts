// scrape.ts: the OLD way. An "agent" that reads the web page meant for humans and guesses.
const html = await (await fetch("http://127.0.0.1:8080/")).text();

// Guess: the price is the first dollar amount on the page.
const match = html.match(/\$(\d+\.\d{2})/);
console.log(match ? `price: $${match[1]}` : "price: NOT FOUND");
