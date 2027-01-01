package com.cephalosophie.kibotos;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * La pose du grand classeur (www/kb/livre/pose.js) : couché, debout, ou comme le téléphone.
 *
 * L'icône du classeur couche l'écran même quand la rotation d'Android est verrouillée, comme une
 * vidéo en plein écran. « auto » rend la main au réglage du téléphone : verrouillé, il le reste.
 * L'activité n'est pas recréée (configChanges du manifeste) : la page garde tout.
 */
@CapacitorPlugin(name = "KbPose")
public class KbPosePlugin extends Plugin {

    @PluginMethod
    public void fixer(PluginCall call) {
        String pose = call.getString("pose", "auto");
        int voulue = "couche".equals(pose)
            ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            : "debout".equals(pose) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(voulue);
            call.resolve();
        });
    }
}
