const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getConfig, updateConfig } = require('../controllers/configuracionController');
const { requireRole } = require('../middleware/auth');

// Ensure upload directory exists
const uploadDir = 'uploads/logo';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

router.get('/', getConfig);
router.put('/', requireRole('ADMIN'), upload.single('logo'), updateConfig);

module.exports = router;
