const {
  withAndroidManifest,
  withInfoPlist,
  withMainApplication,
  withDangerousMod,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const STEP_SENSOR_MODULE_KT = `package com.gymbro.workouttracker

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class StepSensorModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), SensorEventListener {

  private val sensorManager: SensorManager? =
    reactContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
  private val stepSensor: Sensor? =
    sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
  private var listening = false

  override fun getName(): String = "StepSensorModule"

  @ReactMethod
  fun isHardwareSensorAvailable(promise: Promise) {
    promise.resolve(stepSensor != null)
  }

  @ReactMethod
  fun getCurrentSensorSnapshot(promise: Promise) {
    val sensor = stepSensor
    if (sensor == null || sensorManager == null) {
      promise.resolve(null)
      return
    }

    val bootTimeMs = System.currentTimeMillis() - SystemClock.elapsedRealtime()
    val prefs = reactContext.getSharedPreferences("gymbro_step_sensor", Context.MODE_PRIVATE)
    val cachedRaw = prefs.getLong("last_raw_steps", -1L)

    var resolved = false
    val oneShotListener = object : SensorEventListener {
      override fun onSensorChanged(event: SensorEvent?) {
        if (resolved || event == null || event.values.isEmpty()) return
        resolved = true
        sensorManager.unregisterListener(this)
        val raw = event.values[0].toLong()
        prefs.edit()
          .putLong("last_raw_steps", raw)
          .putLong("last_boot_time_ms", bootTimeMs)
          .apply()
        val map = Arguments.createMap().apply {
          putDouble("rawSteps", raw.toDouble())
          putDouble("bootTimeMs", bootTimeMs.toDouble())
        }
        promise.resolve(map)
      }

      override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
    }

    val registered = sensorManager.registerListener(
      oneShotListener,
      sensor,
      SensorManager.SENSOR_DELAY_NORMAL
    )
    if (!registered) {
      if (cachedRaw >= 0) {
        val map = Arguments.createMap().apply {
          putDouble("rawSteps", cachedRaw.toDouble())
          putDouble("bootTimeMs", bootTimeMs.toDouble())
        }
        promise.resolve(map)
      } else {
        promise.resolve(null)
      }
    }
  }

  @ReactMethod
  fun startListening() {
    if (listening || stepSensor == null || sensorManager == null) return
    listening = sensorManager.registerListener(
      this,
      stepSensor,
      SensorManager.SENSOR_DELAY_UI
    )
  }

  @ReactMethod
  fun stopListening() {
    if (!listening || sensorManager == null) return
    sensorManager.unregisterListener(this)
    listening = false
  }

  override fun onSensorChanged(event: SensorEvent?) {
    if (event == null || event.values.isEmpty()) return
    val raw = event.values[0].toLong()
    val bootTimeMs = System.currentTimeMillis() - SystemClock.elapsedRealtime()
    val map = Arguments.createMap().apply {
      putDouble("rawSteps", raw.toDouble())
      putDouble("bootTimeMs", bootTimeMs.toDouble())
    }
    if (reactContext.hasActiveReactInstance()) {
      reactContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit("GymBroStepSensorUpdate", map)
    }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}
`;

const STEP_SENSOR_PACKAGE_KT = `package com.gymbro.workouttracker

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class StepSensorPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(StepSensorModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function ensurePermission(manifest, permissionName) {
  const usesPermissions = manifest['uses-permission'] || [];
  const exists = usesPermissions.some(
    (item) => item.$ && item.$['android:name'] === permissionName
  );
  if (!exists) {
    usesPermissions.push({ $: { 'android:name': permissionName } });
    manifest['uses-permission'] = usesPermissions;
  }
}

module.exports = function withStepCounter(config) {
  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.NSHealthShareUsageDescription =
      cfg.modResults.NSHealthShareUsageDescription ||
      'GymBro reads your daily step count from Apple Health to display your daily movement alongside your workouts.';
    cfg.modResults.NSMotionUsageDescription =
      cfg.modResults.NSMotionUsageDescription ||
      'GymBro uses motion activity for real-time step updates while the app is open.';
    return cfg;
  });

  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    ensurePermission(manifest, 'android.permission.ACTIVITY_RECOGNITION');
    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');
    ensurePermission(manifest, 'android.permission.health.READ_STEPS');
    ensurePermission(manifest, 'android.permission.health.WRITE_STEPS');

    const app = manifest.application?.[0];
    if (app && Array.isArray(app.activity)) {
      const mainActivity = app.activity.find(
        (a) => a.$?.['android:name'] === '.MainActivity'
      );
      if (mainActivity) {
        mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
        const hasHcRationale = mainActivity['intent-filter'].some((f) =>
          (f.action || []).some(
            (a) => a.$?.['android:name'] === 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE'
          )
        );
        if (!hasHcRationale) {
          mainActivity['intent-filter'].push({
            action: [
              {
                $: {
                  'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE',
                },
              },
            ],
          });
        }
        const hasAndroid14Rationale = mainActivity['intent-filter'].some((f) =>
          (f.action || []).some(
            (a) => a.$?.['android:name'] === 'android.intent.action.VIEW_PERMISSION_USAGE'
          )
        );
        if (!hasAndroid14Rationale) {
          mainActivity['intent-filter'].push({
            action: [
              {
                $: {
                  'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE',
                },
              },
            ],
            category: [
              {
                $: {
                  'android:name': 'android.intent.category.HEALTH_PERMISSIONS',
                },
              },
            ],
          });
        }
      }
    }
    return cfg;
  });

  config = withMainApplication(config, (cfg) => {
    const contents = cfg.modResults.contents;
    if (!contents.includes('StepSensorPackage()')) {
      cfg.modResults.contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n              add(StepSensorPackage())'
      );
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkgDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/java/com/gymbro/workouttracker'
      );
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(path.join(pkgDir, 'StepSensorModule.kt'), STEP_SENSOR_MODULE_KT);
      fs.writeFileSync(path.join(pkgDir, 'StepSensorPackage.kt'), STEP_SENSOR_PACKAGE_KT);
      return cfg;
    },
  ]);

  return config;
};
