const express = require('express');
const router = express.Router();
const { getCreditos, registrarAbono } = require('../controllers/creditoController');

router.get('/', getCreditos);
router.post('/:ventaId/abonar', registrarAbono);

module.exports = router;
