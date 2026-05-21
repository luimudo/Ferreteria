const express = require('express');
const router = express.Router();
const { registrarVenta, descargarComprobante, getAll } = require('../controllers/ventaController');

router.get('/', getAll);
router.post('/', registrarVenta);
router.get('/comprobante/:filename', descargarComprobante);

module.exports = router;
