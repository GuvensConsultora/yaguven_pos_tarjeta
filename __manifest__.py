{
    'name': 'Yagüven — Datos de tarjeta en el Punto de Venta',
    'version': '20.0.2.1.1',
    'summary': 'Cupón, lote, terminal, autorización y cuotas del cobro con tarjeta, '
               'cargados en el POS y guardados en el cobro para poder conciliar '
               'después contra la liquidación del adquirente.',
    'description': """
Datos de tarjeta en el Punto de Venta
=====================================

La liquidación del adquirente (Fiserv, Payway, Prisma) identifica cada venta por
**terminal, lote y cupón**. Sin esos datos, el cobro registrado en el POS no se
puede cruzar contra la liquidación y la conciliación se hace a mano.

Este módulo agrega esos campos al cobro del POS y los pide en la pantalla de
pago cuando el medio de pago es una tarjeta.

Qué hace
--------
* Marca configurable ``is_card`` en el medio de pago: **no** se adivina por el
  nombre del método, se define en Ajustes. Un método nuevo funciona sin tocar
  código.
* En la pantalla de cobro, al elegir un medio de tarjeta pide el **cupón**
  (obligatorio) y permite cargar lote, terminal, código de autorización, cuotas,
  marca y últimos dígitos.
* En billeteras (MercadoPago), con «Datos a pedir = Número de operación», pide
  sólo el número de operación: el detalle del pago no trae lote, terminal ni
  cuotas.
* No deja validar la venta si falta el cupón (o el número de operación).
* Los datos quedan en ``pos.payment`` y se pueden ver y filtrar desde el backend.

Nombres de campo alineados con ``yaguven_payment_group``, para que un cobro con
tarjeta hecho en el mostrador y uno hecho en la administración guarden lo mismo
y se puedan cruzar juntos contra la misma liquidación.
""",
    'author': 'Yagüven C.G.',
    'website': 'https://yaguven.com',
    'category': 'Point of Sale',
    'license': 'LGPL-3',
    'depends': ['point_of_sale'],
    'data': [
        'views/pos_payment_method_views.xml',
        'views/pos_payment_views.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            'yaguven_pos_tarjeta/static/src/js/pos_payment.js',
            'yaguven_pos_tarjeta/static/src/js/payment_lines.js',
            'yaguven_pos_tarjeta/static/src/js/payment_screen.js',
            'yaguven_pos_tarjeta/static/src/xml/payment_screen.xml',
        ],
    },
    'installable': True,
    'application': False,
}
