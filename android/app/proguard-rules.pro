# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# ML Kit text recognition (Photostream OCR blur, ImageBlur.kt). Its internal classes are wired
# together reflectively, and the consumer rules ML Kit ships do not cover it: under R8,
# TextRecognition.getClient threw a NullPointerException inside
# com.google.mlkit.vision.text.internal, so text was never blurred. Kept whole because the
# classes involved are obfuscated (zzo, zzp, ...) and change between ML Kit releases.
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_** { *; }
