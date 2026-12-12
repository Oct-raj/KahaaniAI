package app.optimus.listener

import android.content.Context

object Prefs {
    private const val FILE = "optimus_prefs"
    private const val KEY_TARGET_PKG = "target_package"
    private const val KEY_TARGET_LABEL = "target_label"

    fun targetPackage(ctx: Context): String? =
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY_TARGET_PKG, null)

    fun targetLabel(ctx: Context): String? =
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY_TARGET_LABEL, null)

    fun setTarget(ctx: Context, pkg: String, label: String) {
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit()
            .putString(KEY_TARGET_PKG, pkg)
            .putString(KEY_TARGET_LABEL, label)
            .apply()
    }
}
