package com.jc69prod.cartesdemarc;

import android.app.Activity;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.List;

/**
 * Plugin Capacitor léger pour Google Play Billing (v7.1.1) — achats intégrés consommables.
 * Produit principal : "lecture_marc" (0,99 €) — une lecture complète sans publicité.
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall;
    private String pendingProductId;

    private synchronized void ensureConnected(Runnable onReady, java.util.function.Consumer<String> onError) {
        if (billingClient == null) {
            billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(
                    PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
                )
                .build();
        }
        if (billingClient.isReady()) {
            onReady.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    onReady.run();
                } else {
                    onError.accept("Google Play indisponible (" + result.getDebugMessage() + ")");
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // La reconnexion se fera automatiquement au prochain appel via ensureConnected
            }
        });
    }

    private void queryProduct(
        String productId,
        java.util.function.Consumer<ProductDetails> onFound,
        java.util.function.Consumer<String> onError
    ) {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId)
            .setProductType(BillingClient.ProductType.INAPP)
            .build();

        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product))
            .build();

        billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                onError.accept("Impossible de consulter le prix Google Play.");
                return;
            }
            List<ProductDetails> detailsList = queryResult != null ? queryResult.getProductDetailsList() : null;
            if (detailsList == null || detailsList.isEmpty()) {
                onError.accept("Produit non disponible sur Google Play pour le moment.");
                return;
            }
            onFound.accept(detailsList.get(0));
        });
    }

    @PluginMethod
    public void getProduct(PluginCall call) {
        String productId = call.getString("productId", "lecture_marc");
        ensureConnected(
            () -> queryProduct(
                productId,
                details -> {
                    JSObject ret = new JSObject();
                    ret.put("available", true);
                    ret.put("productId", details.getProductId());
                    ret.put("title", details.getTitle());
                    if (details.getOneTimePurchaseOfferDetails() != null) {
                        ret.put("formattedPrice", details.getOneTimePurchaseOfferDetails().getFormattedPrice());
                        ret.put("priceAmountMicros", details.getOneTimePurchaseOfferDetails().getPriceAmountMicros());
                        ret.put("priceCurrencyCode", details.getOneTimePurchaseOfferDetails().getPriceCurrencyCode());
                    }
                    call.resolve(ret);
                },
                err -> {
                    JSObject ret = new JSObject();
                    ret.put("available", false);
                    ret.put("reason", err);
                    call.resolve(ret);
                }
            ),
            err -> {
                JSObject ret = new JSObject();
                ret.put("available", false);
                ret.put("reason", err);
                call.resolve(ret);
            }
        );
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId", "lecture_marc");
        if (pendingPurchaseCall != null) {
            call.reject("Un achat est déjà en cours.");
            return;
        }
        ensureConnected(
            () -> queryProduct(
                productId,
                details -> {
                    Activity activity = getActivity();
                    if (activity == null) {
                        call.reject("Activité Android indisponible.");
                        return;
                    }
                    BillingFlowParams.ProductDetailsParams pdParams = BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .build();
                    BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(pdParams))
                        .build();

                    pendingPurchaseCall = call;
                    pendingProductId = productId;
                    activity.runOnUiThread(() -> {
                        BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
                        if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                            PluginCall failed = pendingPurchaseCall;
                            pendingPurchaseCall = null;
                            pendingProductId = null;
                            if (failed != null) {
                                failed.reject("Impossible d’ouvrir le paiement Google Play.");
                            }
                        }
                    });
                },
                call::reject
            ),
            call::reject
        );
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, @Nullable List<Purchase> purchases) {
        PluginCall call = pendingPurchaseCall;
        String targetProduct = pendingProductId;
        pendingPurchaseCall = null;
        pendingProductId = null;
        if (call == null) return;

        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            call.reject("Achat annulé.", "USER_CANCELED");
            return;
        }
        if (code != BillingClient.BillingResponseCode.OK || purchases == null || purchases.isEmpty()) {
            call.reject("Le paiement Google Play n’a pas abouti (" + result.getDebugMessage() + ").");
            return;
        }

        for (Purchase p : purchases) {
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                if (targetProduct == null || p.getProducts().contains(targetProduct)) {
                    JSObject ret = new JSObject();
                    ret.put("purchaseToken", p.getPurchaseToken());
                    ret.put("orderId", p.getOrderId() != null ? p.getOrderId() : "");
                    ret.put("productId", targetProduct != null ? targetProduct : (p.getProducts().isEmpty() ? "" : p.getProducts().get(0)));
                    ret.put("packageName", p.getPackageName());
                    call.resolve(ret);
                    return;
                }
            } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                call.reject("Paiement en attente de validation par Google Play.", "PENDING");
                return;
            }
        }
        call.reject("Achat non confirmé par Google Play.");
    }

    @PluginMethod
    public void consume(PluginCall call) {
        String token = call.getString("purchaseToken");
        if (token == null || token.isEmpty()) {
            call.reject("purchaseToken manquant");
            return;
        }
        ensureConnected(
            () -> {
                ConsumeParams params = ConsumeParams.newBuilder().setPurchaseToken(token).build();
                billingClient.consumeAsync(params, (result, outToken) -> {
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        JSObject ret = new JSObject();
                        ret.put("consumed", true);
                        call.resolve(ret);
                    } else {
                        call.reject("Échec de consommation (" + result.getDebugMessage() + ")");
                    }
                });
            },
            call::reject
        );
    }

    @PluginMethod
    public void getPendingPurchase(PluginCall call) {
        String productId = call.getString("productId", "lecture_marc");
        ensureConnected(
            () -> {
                QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                billingClient.queryPurchasesAsync(params, (result, purchases) -> {
                    JSObject ret = new JSObject();
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                        for (Purchase p : purchases) {
                            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && p.getProducts().contains(productId)) {
                                ret.put("found", true);
                                ret.put("purchaseToken", p.getPurchaseToken());
                                ret.put("orderId", p.getOrderId() != null ? p.getOrderId() : "");
                                ret.put("productId", productId);
                                call.resolve(ret);
                                return;
                            }
                        }
                    }
                    ret.put("found", false);
                    call.resolve(ret);
                });
            },
            err -> {
                JSObject ret = new JSObject();
                ret.put("found", false);
                call.resolve(ret);
            }
        );
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null) {
            billingClient.endConnection();
            billingClient = null;
        }
        super.handleOnDestroy();
    }
}
