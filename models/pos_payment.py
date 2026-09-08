from odoo import _, api, fields, models
from odoo.exceptions import ValidationError


class PosPayment(models.Model):
    _inherit = 'pos.payment'

    # ── Los tres que identifican la operación en la liquidación ───────────
    # El adquirente liquida por (terminal, lote, cupón). Sin eso, el cobro no
    # se puede cruzar contra el resumen y la conciliación se hace a mano.
    card_voucher_number = fields.Char(
        string='Cupón', index=True,
        help='Número de cupón del ticket de la terminal. Es el dato que '
             'identifica la operación en la liquidación del adquirente.')
    card_batch_number = fields.Char(
        string='Lote',
        help='Número de lote del cierre de la terminal. Opcional: se puede '
             'deducir del cierre del día.')
    card_terminal = fields.Char(
        string='Terminal',
        help='Número de terminal que procesó la operación.')

    # ── Complementarios ───────────────────────────────────────────────────
    card_authorization_code = fields.Char(string='Código de autorización')
    card_installments = fields.Integer(
        string='Cuotas',
        help='Cantidad de cuotas. Define si la venta tiene costo financiero en '
             'la liquidación.')

    # `card_brand`, `card_no`, `card_type` y `cardholder_name` YA EXISTEN en
    # pos.payment de fábrica (los llena una terminal integrada). NO se
    # redefinen: redefinir un campo nativo le hace perder los atributos que
    # trae y puede romper la base. Se reusan tal como están.

    # `is_card` viaja al cobro para que las vistas y la validación no tengan
    # que ir a buscarlo al medio de pago en cada línea.
    is_card = fields.Boolean(
        related='payment_method_id.is_card', store=True, string='Es tarjeta')

    @api.constrains('is_card', 'card_voucher_number', 'amount')
    def _check_card_voucher(self):
        """El cupón es obligatorio en los cobros con tarjeta.

        Sin cupón el cobro no cruza contra la liquidación y alguien lo tiene que
        buscar a mano después. Se valida en el servidor además de en la pantalla:
        la validación del POS se puede saltear con una sincronización directa.

        Los cobros de importe cero (una devolución que compensa) no lo exigen.
        """
        for pago in self:
            if not pago.is_card or not pago.amount:
                continue
            if not (pago.card_voucher_number or '').strip():
                raise ValidationError(_(
                    'Falta el número de cupón del cobro con %(medio)s.\n\n'
                    'Es el número que figura en el ticket de la terminal, y es '
                    'el que permite cruzar este cobro contra la liquidación.',
                    medio=pago.payment_method_id.display_name))

    @api.model
    def _load_pos_data_fields(self, config):
        """Campos que el POS baja al abrir la sesión.

        Sin declararlos acá el navegador no los conoce y se pierden al
        sincronizar, aunque la pantalla los muestre.

        OJO — UNA LISTA VACIA SIGNIFICA «TODOS LOS CAMPOS», NO «NINGUNO».
        Lo decide `pos.session._load_pos_data_relations` (pos_session.py):

            if (name not in fields and len(fields)) or ...: continue

        Con `fields == []` la condición nunca corta y baja el modelo entero;
        apenas la lista tiene un elemento, pasa a ser restrictiva. `pos.payment`
        NO define este método en el core (cae en el mixin, que devuelve `[]`),
        así que sumarle nombres al `super()` deja al POS conociendo SOLO los
        nombres sumados: sin `pos_order_id` ni `payment_method_id`. La linea de
        pago se crea huerfana y `setAmount()` revienta con
        «Cannot read properties of undefined (reading 'assertEditable')» al
        elegir CUALQUIER medio de pago. Lupatini, 08/09/2026.

        Por eso, si el super devuelve vacio se devuelve vacio: los campos de
        abajo ya vienen incluidos dentro de «todos».
        """
        fields_list = super()._load_pos_data_fields(config)
        if not fields_list:
            return fields_list
        return fields_list + [
            'card_voucher_number', 'card_batch_number', 'card_terminal',
            'card_authorization_code', 'card_installments', 'is_card',
        ]
