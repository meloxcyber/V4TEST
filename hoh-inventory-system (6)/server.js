
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 8080;

const distPath = path.join(__dirname, 'dist');

// Serve all static files from the 'dist' directory
app.use(express.static(distPath));

// For any other request, serve the index.html file for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
