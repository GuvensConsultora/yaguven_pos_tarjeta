import { PaymentScreen } from "@point_of_sale/app/screens/payment_screen/payment_screen";
import OrderPaymentValidation from "@point_of_sale/app/utils/order_payment_validation";
import { patch } from "@web/core/utils/patch";
import { _t } from "@web/core/l10n/translation";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";

/**
 * No deja validar la venta si falta el cupón de un cobro con tarjeta.
 *
 * El servidor también lo valida (`_check_card_voucher`): esto es para que el
 * cajero se entere ACÁ, con el ticket de la terminal todavía en la mano, y no
 * después con un error de sincronización que no sabe cómo resolver.
 */
patch(PaymentScreen.prototype, {
    /**
     * Graba un dato del cupón en la línea de pago.
     *
     * Va por acá y no por un `t-model` para poder normalizar de una sola vez
     * (los cajeros tipean con espacios) y para que el cambio se propague a la
     * orden, que es lo que después se sincroniza.
     */
    setCardField(line, campo, valor) {
        // El record del POS es reactivo: asignarle el campo ya propaga a la
        // orden y a la pantalla. En O19 no existe `recomputeOrderData()` (se
        // llamaba con `?.`, asi que no rompia nada, pero tampoco hacia nada).
        line[campo] = typeof valor === "string" ? valor.trim() : valor;
    },
});

/**
 * Odoo 20: el botón Validar ya no pasa por PaymentScreen.validateOrder sino por
 * OrderPaymentValidation (también la usa la validación rápida). El control del
 * cupón va en isOrderValid, que corre en los dos caminos.
 */
patch(OrderPaymentValidation.prototype, {
    async isOrderValid(isForceValidate) {
        // `this.paymentLines` es el getter de OrderPaymentValidation (las líneas
        // de pago de la orden que se valida).
        const sinCupon = this.paymentLines.filter((linea) => linea.missingVoucher);

        if (sinCupon.length) {
            const medios = sinCupon
                .map((l) => l.payment_method_id.name)
                .join(", ");
            if (sinCupon.every((l) => l.payment_method_id.card_data_mode === "operation")) {
                this.pos.dialog.add(AlertDialog, {
                    title: _t("Falta el número de operación"),
                    body: _t(
                        "Cargá el número de operación del cobro con %s.\n\n" +
                            "Es el que figura en el detalle del pago. Sin ese dato " +
                            "el cobro no se puede cruzar después contra la liquidación.",
                        medios
                    ),
                });
                return false;
            }
            this.pos.dialog.add(AlertDialog, {
                title: _t("Falta el número de cupón"),
                body: _t(
                    "Cargá el número de cupón del cobro con %s.\n\n" +
                        "Es el número que figura en el ticket de la terminal. " +
                        "Sin ese dato el cobro no se puede cruzar después contra " +
                        "la liquidación de la tarjeta.",
                    medios
                ),
            });
            return false;
        }
        return super.isOrderValid(isForceValidate);
    },
});
