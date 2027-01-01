package app.calc.mentalism;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.EditText;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private AlertDialog dialog;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tts = new TextToSpeech(this, status -> {});
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                // only the saved server may load inside the app
                String host = Uri.parse(link()).getHost();
                return host == null || !host.equals(r.getUrl().getHost());
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) ask();
            }
        });
        setContentView(web);
        if (link().isEmpty()) ask(); else web.loadUrl(link());
    }

    private String link() {
        return getPreferences(MODE_PRIVATE).getString("link", "");
    }

    private void ask() {
        if (dialog != null && dialog.isShowing()) return;
        EditText input = new EditText(this);
        input.setHint("https://your-app.onrender.com/p/1234");
        input.setText(link());
        dialog = new AlertDialog.Builder(this)
            .setTitle("Server link")
            .setView(input)
            .setCancelable(false)
            .setPositiveButton("Open", (d, w) -> {
                String url = input.getText().toString().trim();
                if (!url.startsWith("https://")) url = "https://" + url;
                getPreferences(MODE_PRIVATE).edit().putString("link", url).apply();
                web.loadUrl(url);
            })
            .show();
    }

    // WebView has no built-in speech or share, so the page calls these
    private class Bridge {
        @JavascriptInterface
        public void speak(String text) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "peek");
        }
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "Share"));
        }
    }

    @Override
    protected void onDestroy() {
        tts.shutdown();
        super.onDestroy();
    }
}
