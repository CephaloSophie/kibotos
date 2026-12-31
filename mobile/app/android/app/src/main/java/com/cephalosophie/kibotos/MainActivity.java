package com.cephalosophie.kibotos;

import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // Android 17 isole le réseau local : sans cette permission, le WebView ne
    // joint pas un serveur Kibôtos de la maison (192.168.x.x, ou 10.0.2.2 depuis
    // l'émulateur), même en HTTP autorisé.
    private static final String RESEAU_LOCAL = "android.permission.ACCESS_LOCAL_NETWORK";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Le lecteur de cartes natif (caméra et lecture du texte) : avant super.onCreate, qui monte le pont.
        registerPlugin(KbCameraPlugin.class);
        registerPlugin(KbPosePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (Build.VERSION.SDK_INT >= 37 && checkSelfPermission(RESEAU_LOCAL) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { RESEAU_LOCAL }, 1);
        }
    }
}
