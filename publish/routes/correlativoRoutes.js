const express = require('express');
const router = express.Router();
const correlativoController = require('../controllers/correlativoController');

router.get('/', correlativoController.getAll);
router.put('/:id', correlativoController.update);

module.exports = router;
