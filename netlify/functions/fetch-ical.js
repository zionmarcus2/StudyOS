const https = require("https");
const http = require("http");

exports.handler = async function (event) {
  const url = event.queryStringParameters?.url;

  if (!url) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Missing url parameter" }),
    };
  }

  if (!url.includes("instructure.com") && !url.includes("canvas")) {
    return {
      statusCode: 403,
      body: JSON.stringify({ error: "Only Canvas URLs are allowed" }),
    };
  }

  return new Promise((resolve) => {
    const client = url.startsWith("https") ? https : http;

    client.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        resolve({
          statusCode: 200,
          headers: {
            "Content-Type": "text/calendar",
            "Access-Control-Allow-Origin": "*",
          },
          body: data,
        });
      });
    }).on("error", (err) => {
      resolve({
        statusCode: 500,
        body: JSON.stringify({ error: err.message }),
      });
    });
  });
};
