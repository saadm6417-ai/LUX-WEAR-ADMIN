package com.luxwear.admin;

import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private boolean firstPage = true;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Bridge bridge = getBridge();
        if (bridge == null) return;
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                try {
                    String script = readInjectedScript();
                    String currentUrl = webView.getUrl() == null ? "" : webView.getUrl();
                    boolean loginOrDashboard = currentUrl.contains("admin-login.html") ||
                        currentUrl.contains("admin-dashboard.html");
                    boolean coldStart = firstPage && loginOrDashboard;
                    if (loginOrDashboard) firstPage = false;
                    String js = "window.__LUXWEAR_COLD_START=" + coldStart + ";\n" + script;
                    webView.evaluateJavascript(js, null);
                } catch (Exception e) {
                    android.util.Log.e("LUXWEAR", "Could not inject native app helpers", e);
                }
            }
        });
    }

    private String readInjectedScript() throws Exception {
        try (InputStream input = getAssets().open("public/luxwear-android-injected.js");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            return output.toString("UTF-8");
        }
    }
}
