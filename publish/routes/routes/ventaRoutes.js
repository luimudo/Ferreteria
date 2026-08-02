const express = require('express');
const router = express.Router();
const { registrarVenta, descargarComprobante, getAll, anularVenta } = require('../controllers/ventaController');
const { requireRole } = require('../middleware/auth');

router.get('/', getAll);
router.post('/', registrarVenta);
router.patch('/:id/anular', requireRole('ADMIN'), anularVenta);
router.get('/comprobante/:filename', descargarComprobante);

module.exports = router;
