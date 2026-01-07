const express = require('express');
const router = express.Router();
const { registrarVenta, descargarComprobante } = require('../controllers/ventaController');

router.post('/', registrarVenta);
router.get('/comprobante/:filename', descargarComprobante);

module.exports = router;
