# TikTokLiteTweakTheme

アカウントタブ長押しで開く TikPatch 設定メニューの見た目だけを差し替える
テーマ dylib（B案「TikTokダーク風」）。機能・遷移・保存は既存の
TikTokLiteTweakCore / TikTokLiteTweak が担当し、この dylib は
TLSettingsViewController 他の表示系メソッドだけを swizzle する。

- ルート: 黒基調＋シアン/レッドのグラデーションヒーロー、状態チップ、
  色付き SF Symbol タイル付きカード行
- 子画面（機能/通信遮断/軽量化/最近保存/データ管理）: ダーク背景、
  白文字、赤スイッチ、絵文字プレフィックス除去

## ビルド（Linux + LLVM、iOS SDK 不要）

UIKit/Foundation/QuartzCore の .tbd スタブを用意して:

```sh
clang -target arm64-apple-ios15.0 -fobjc-arc -fblocks -O2 \
  -c TikTokLiteTweakTheme.m -o theme.o
ld64.lld -dylib -arch arm64 -platform_version ios 15.0 18.6 \
  -install_name @rpath/TikTokLiteTweakTheme.dylib \
  -F stubs -framework UIKit -framework Foundation -framework QuartzCore \
  -undefined dynamic_lookup -dead_strip -S theme.o \
  -o TikTokLiteTweakTheme.dylib
```

生成した dylib は js/tweak-dylib.js の TWEAK_THEME_DYLIB_B64 に
base64 で埋め込み、js/app.js が Core → UI → Theme の順で注入する。
