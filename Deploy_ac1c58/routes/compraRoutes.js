const express = require('express');
const router = express.Router();
const compraController = require('../controllers/compraController');

router.get('/', compraController.getAll);
router.post('/', compraController.create);

module.exports = router;
