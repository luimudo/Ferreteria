const express = require('express');
const { requireRole } = require('../middleware/auth');
const { getMovimientos } = require('../controllers/cajaController');

const router = express.Router();
router.get('/', requireRole('ADMIN'), getMovimientos);
module.exports = router;
