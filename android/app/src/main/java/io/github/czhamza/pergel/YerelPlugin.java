package io.github.czhamza.pergel;

import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Hazır eklentilerde olmayan birkaç iş: yazdırma, telefon ayarlarını açma, Pergel'e gönderilen yedek dosyası. */
@CapacitorPlugin(name = "Yerel")
public class YerelPlugin extends Plugin {

    private static final int EN_BUYUK_DOSYA = 20 * 1024 * 1024;

    @Override
    public void load() {
        gelenDosya(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        gelenDosya(intent);
    }

    /** "Paylaş" ya da "Birlikte aç" ile gelen dosyanın içini web tarafına verir */
    private void gelenDosya(Intent intent) {
        if (intent == null) return;
        String eylem = intent.getAction();
        boolean paylasim = Intent.ACTION_SEND.equals(eylem);
        if (!paylasim && !Intent.ACTION_VIEW.equals(eylem)) return;
        // Son uygulamalar listesinden dönünce Android aynı isteği yeniden verir
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        final Uri adres = paylasim ? paylasilan(intent) : intent.getData();
        getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
        getBridge()
            .execute(() -> {
                JSObject sonuc = new JSObject();
                try {
                    sonuc.put("metin", oku(adres));
                } catch (IOException | SecurityException e) {
                    sonuc.put("metin", "");
                }
                notifyListeners("dosyaGeldi", sonuc, true);
            });
    }

    @SuppressWarnings("deprecation")
    private Uri paylasilan(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) return intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
        return intent.getParcelableExtra(Intent.EXTRA_STREAM);
    }

    private String oku(Uri adres) throws IOException {
        // Yalnızca başka uygulamanın verdiği içerik okunur; dosya yolu (file://) kabul edilmez
        if (adres == null || !"content".equals(adres.getScheme())) throw new IOException("Dosya yok");
        try (InputStream giris = getContext().getContentResolver().openInputStream(adres)) {
            if (giris == null) throw new IOException("Dosya açılamadı");
            ByteArrayOutputStream cikis = new ByteArrayOutputStream();
            byte[] parca = new byte[16 * 1024];
            int n;
            while ((n = giris.read(parca)) > 0) {
                if (cikis.size() + n > EN_BUYUK_DOSYA) throw new IOException("Dosya çok büyük");
                cikis.write(parca, 0, n);
            }
            return new String(cikis.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** Kullanıcı ya da telefon, uygulamanın arka planda çalışmasını kısıtlamış mı? (alarmlar gecikir ya da gelmez) */
    @PluginMethod
    public void durum(PluginCall call) {
        boolean kisitli = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ActivityManager am = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
            kisitli = am != null && am.isBackgroundRestricted();
        }
        JSObject sonuc = new JSObject();
        sonuc.put("kisitli", kisitli);
        call.resolve(sonuc);
    }

    /** Telefonun ayarlarında Pergel'in sayfasını açar: "bildirim" ya da "uygulama" (pil kısıtlaması burada) */
    @PluginMethod
    public void ayarAc(PluginCall call) {
        Intent uygulama = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        Intent bildirim = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        try {
            getActivity().startActivity("bildirim".equals(call.getString("sayfa")) ? bildirim : uygulama);
        } catch (ActivityNotFoundException e) {
            getActivity().startActivity(uygulama);
        }
        call.resolve();
    }

    /** WebView'da window.print() çalışmaz; Android'in yazdırma ekranı (PDF olarak kaydet dahil) açılır */
    @PluginMethod
    public void yazdir(PluginCall call) {
        String baslik = call.getString("baslik", "Pergel");
        getActivity()
            .runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                PrintAttributes a4 = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                pm.print(baslik, getBridge().getWebView().createPrintDocumentAdapter(baslik), a4);
                call.resolve();
            });
    }

    /** Paylaşım klasöründeki dosyayı uygun uygulamada açar (ör. takvim dosyası). Açacak uygulama yoksa reddeder. */
    @PluginMethod
    public void dosyaAc(PluginCall call) {
        String yol = Uri.parse(call.getString("adres", "")).getPath();
        if (yol == null) {
            call.reject("Dosya yok");
            return;
        }
        try {
            Uri adres = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", new File(yol));
            Intent ac = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(adres, call.getString("tur"))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(ac);
            call.resolve();
        } catch (ActivityNotFoundException | IllegalArgumentException e) {
            call.reject("Dosyayı açacak uygulama yok");
        }
    }
}
