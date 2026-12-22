package io.github.czhamza.pergel;

import android.content.ComponentName;
import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(YerelPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Pergel'den yapılan paylaşmada listede Pergel'in kendisi ("yedeği yükle") çıkmasın */
    @Override
    @SuppressWarnings("deprecation")
    public void startActivityForResult(Intent istek, int kod, Bundle secenekler) {
        if (Intent.ACTION_CHOOSER.equals(istek.getAction())) {
            istek.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new ComponentName[] { getComponentName() });
        }
        super.startActivityForResult(istek, kod, secenekler);
    }
}
