import { PaymentScreen } from "@point_of_sale/app/screens/payment_screen/payment_screen";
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
        line[campo] =
            typeof valor === "string" ? valor.trim() : valor;
        this.currentOrder.recomputeOrderData?.();
    },

    async validateOrder(isForceValidate) {
        const sinCupon = this.currentOrder
            .getPaymentlines()
            .filter((linea) => linea.missingVoucher);

        if (sinCupon.length) {
            const medios = sinCupon
                .map((l) => l.payment_method_id.name)
                .join(", ");
            this.dialog.add(AlertDialog, {
                title: _t("Falta el número de cupón"),
                body: _t(
                    "Cargá el número de cupón del cobro con %s.\n\n" +
                        "Es el número que figura en el ticket de la terminal. " +
                        "Sin ese dato el cobro no se puede cruzar después contra " +
                        "la liquidación de la tarjeta.",
                    medios
                ),
            });
            return;
        }
        return super.validateOrder(isForceValidate);
    },
});
