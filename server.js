const express = require('express');
const pool = require('./db');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const https = require('https'); 

const app = express();
app.use(express.json());
app.use(cors());

// 1. Photos ko browser par live dekhne ke liye static path
app.use('/my-photos', express.static(path.join(__dirname, 'uploads')));

// 2. Folder auto-create logic (agar 'uploads' folder nahi hai toh ban jaye)
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)){ 
    fs.mkdirSync(uploadDir); 
    console.log("📁 'uploads' folder background mein ban gaya!");
}

// 3. Multer Storage Setting (Photo ko unique naam dene ke liye)
const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'uploads/'); },
  filename: (req, file, cb) => { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

// 4. Home Route
app.get('/', (req, res) => {
  res.send('Backend Server Ekdum Mast Chal Raha Hai! 🚀');
});

// 5. REGISTER WITH PHOTO ROUTE (Data aur Photo ek saath Database mein jayenge)
app.post('/register-with-photo', upload.single('profilePic'), async (req, res) => {
  try {
    const { name, email } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ status: "Fail", message: "Photo upload karna zaroori hai!" });
    }

    // Photo ka link jo database aur browser dono mein chalega
    const photoUrl = `http://localhost:9000/my-photos/${req.file.filename}`;

    // Database mein 'image_url' ka column agar nahi hai toh jod do
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS image_url VARCHAR(255);`);
    
    // Database ke andar Name, Email aur Photo URL teeno ek saath insert karein
    const insertQuery = 'INSERT INTO users (name, email, image_url) VALUES ($1, $2, $3) RETURNING *;';
    const result = await pool.query(insertQuery, [name, email, photoUrl]);

    res.json({ 
      status: "Success", 
      message: "User aur Photo dono Database mein save ho gaye! 📊📸",
      user_data: result.rows[0] 
    });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

// 6. DELETE ROUTE (Purana wala)
app.delete('/delete-user/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *;', [id]);
    if (result.rows.length === 0) return res.status(404).json({ status: "Fail", message: "User nahi mila" });
    res.json({ status: "Success", message: `ID ${id} delete ho gaya!` });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 7. HTTPS Server Setup (Fallback ke sath)
try {
  // Agar project folder mein key.pem aur cert.pem files hain toh read karein
  const options = {
    key: fs.readFileSync(path.join(__dirname, 'key.pem')),
    cert: fs.readFileSync(path.join(__dirname, 'cert.pem'))
  };

  const PORT = 9000;
  https.createServer(options, app).listen(PORT, () => {
    console.log(`🔒 Secure HTTPS Server live at: https://localhost:${PORT}`);
  });
} catch (error) {
  // Agar SSL files nahi milti hain, toh server crash nahi hoga balki HTTP par chalega
  console.log("⚠️ SSL Files nahi mili, normal HTTP mode par chal rahe hain...");
  
  const PORT = 9000;
  app.listen(PORT, () => {
    console.log(`🔥 Server port ${PORT} par HTTP mode par live hai!`);
  });
}

