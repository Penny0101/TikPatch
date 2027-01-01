"use strict";
/* TikTokLiteTweak catalog: block/noop candidates (TikTok 48.1.0 strings analysis) */
const TWEAK_CATALOG = {
  "categories": [
    {
      "id": "log",
      "name": "ログ・計測通信"
    },
    {
      "id": "ads",
      "name": "広告・計測SDK"
    },
    {
      "id": "push",
      "name": "プッシュ・通知"
    },
    {
      "id": "feature",
      "name": "不要機能の通信"
    },
    {
      "id": "startup_front",
      "name": "起動前半の処理"
    },
    {
      "id": "preload",
      "name": "プリロード停止"
    },
    {
      "id": "experimental",
      "name": "実験的な実装"
    }
  ],
  "items": [
    {
      "blockHosts": [
        "analytics.tiktok.com",
        "app-analytics-services.com",
        "app-analytics-services-att.com",
        "www.google-analytics.com"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "計測送信を止める",
      "evidence": "analytics.tiktok.com 3件、app-analytics-services系 8件、google-analytics 4件",
      "id": "log_analytics",
      "name": "Analytics（analytics.tiktok.com等）",
      "presets": [
        "safe",
        "max"
      ]
    },
    {
      "blockHosts": [
        "mon.isnssdk.com",
        "mon.tiktokv.com",
        "mon-va.tiktokv.com"
      ],
      "blockPaths": [
        "/monitor/collect",
        "/monitor/appmonitor",
        "/collect_with_multiple_header"
      ],
      "cat": "log",
      "danger": "low",
      "desc": "クラッシュ・性能等の計測送信を止める。設定配信（gecko）は止めない",
      "evidence": "実機解析で mon系ホストから /monitor/collect 送信を確認。stringsにも実在",
      "id": "log_monitor",
      "name": "計測送信（monitor/collect）",
      "presets": [
        "safe",
        "max"
      ]
    },
    {
      "cat": "log",
      "danger": "medium",
      "desc": "IP直打ちの /q（HTTPDNSの名前解決と推定）を止め、通常のDNSに任せる。接続が遅くなる可能性",
      "evidence": "実機解析でIP直打ち /q が31回。stringsに https://%@/q?host=%@ 実在",
      "id": "net_httpdns",
      "name": "HTTPDNS（IP直打ち/q）",
      "presets": [],
      "unverified": true
    },
    {
      "blockHosts": [
        "ads.tiktok.com",
        "ad-instantpage-sg.tiktokv.com"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "広告関連通信を止める",
      "evidence": "ads.tiktok.com 12件",
      "id": "ads_host",
      "name": "広告ホスト（ads.tiktok.com）",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/api/ad/splash",
        "/api/ad/v1/splash"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "スプラッシュ広告の取得を止める",
      "evidence": "/api/ad/splash/ と /api/ad/v1/splash/stock/ 実在",
      "id": "ads_splash",
      "name": "起動時広告（/api/ad/splash）",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "app-ads-services",
        "googleadservices"
      ],
      "blockHosts": [
        "www.googleadservices.com",
        "www.app-ads-services.com",
        "odm.app-ads-services.com",
        "api-adservices.apple.com",
        "ugattribution-sg.tiktokv.com"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "Google/Apple広告計測・流入計測を止める",
      "evidence": "googleadservices 2件、app-ads-services系 4件、api-adservices.apple.com 1件、ugattribution 1件",
      "id": "ads_sdk",
      "name": "外部広告計測SDK",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/tiktok/v1/ad/candidate/",
        "/tiktok/v1/ad/incentive/",
        "/tiktok/v1/ad/long_video/mid_roll/",
        "/tiktok/v1/ad/live/component/detail/",
        "/tiktok/v1/ad/brand_zone/",
        "/tiktok/v1/ad/profile_page/",
        "/tiktok/v1/skylight/ad",
        "/tiktok/ug/landing/ads/",
        "/tiktok/minis/adplacement/",
        "/api/ad/v1/search/card/query",
        "/api/ad/v1/landingpage/"
      ],
      "cat": "ads",
      "danger": "medium",
      "desc": "広告候補・インセンティブ・中間広告等の取得を止める。フィード自体は止めない",
      "evidence": "48.1.0 stringsに各パス実在。フィード内広告が別取得かは実機未確認",
      "id": "ads_paths",
      "name": "広告取得・表示系パス",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "cat": "ads",
      "danger": "low",
      "desc": "フィード応答内に混ざって届く広告モデルを、公式フィルタで除去する。通信遮断では消えないフィード内広告用",
      "evidence": "48.1.0でAWEAwemeModel isAds、TTKHotListDataAdFilter removeAdInAwemeModelList:pullType:、AWECommerceModuleService shouldRemoveFeedAds（デフォルトNO）実在確認。実機未確認",
      "id": "ads_feed_remove",
      "name": "フィード広告除去（shouldRemoveFeedAds）",
      "presets": [
        "focus",
        "max"
      ],
      "unverified": true
    },
    {
      "blockHostContains": [
        "pangle-ads",
        "doubleclick",
        "adnxs"
      ],
      "blockHosts": [
        "pangle-ads.com",
        "www.doubleclick.net",
        "doubleclick.net",
        "adnxs.com",
        "adnxs-simple.com",
        "singular.net",
        "kochava.com",
        "tenjin.io",
        "inmobi.com"
      ],
      "blockPaths": [
        "/anchor/ads/event/report/",
        "/partnership/click_attribution_report/",
        "/sub/leads/event/report/",
        "/api/ad/v1/data_interact",
        "/api/ad/v1/iab/ccl_report",
        "/api/ad/v1/iab/cf_report",
        "/tiktok/v1/ad/incentive/action/report/"
      ],
      "cat": "ads",
      "danger": "low",
      "desc": "広告の表示・クリック計測と外部計測SDK送信を止める",
      "evidence": "48.1.0 stringsに各パス・ホスト実在",
      "id": "ads_measure",
      "name": "広告計測・レポート送信",
      "presets": [
        "safe",
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/service/1/app_notice_status"
      ],
      "cat": "push",
      "danger": "medium",
      "desc": "通知関連の取得を止める",
      "evidence": "/service/1/app_notice_status/ 実在",
      "id": "push_notice",
      "name": "通知ステータス取得（app_notice_status）",
      "presets": [
        "max"
      ]
    },
    {
      "blockHostContains": [
        "tiktokglobalshop",
        "shop.tiktok"
      ],
      "blockHosts": [
        "oec-api.tiktokv.com",
        "shop.tiktok.com"
      ],
      "blockPaths": [
        "/api/shop",
        "/api/v1/shop",
        "/api/v2/shop",
        "/api/v1/mall",
        "/api/v2/mall",
        "/api/v1/shop_tab",
        "/api/v1/oec",
        "/aweme/v1/oec",
        "/api/ad/acshop",
        "/api/oec/",
        "mall/homepage",
        "shop_tab/landing"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "TikTok Shop関連を止める",
      "evidence": "oec-api.tiktokv.com 8件、/api/shop/ 15件",
      "id": "feat_shop",
      "name": "ショップ通信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "pipo-wallet"
      ],
      "blockPaths": [
        "/api/money/"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "残高・決済関連を止める",
      "evidence": "pipo-wallet.tiktokv.eu 2件、/api/money/ 系実在",
      "id": "feat_wallet",
      "name": "ウォレット・決済通信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockPaths": [
        "/api/app/effect_meta",
        "/api/effect/"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "撮影エフェクトの取得を止める。視聴には不要",
      "evidence": "effectcdnホスト群 66件、/api/app/effect_meta 実在",
      "id": "feat_effect",
      "name": "エフェクト配信",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHosts": [
        "tako.tiktokv.com",
        "speech.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "low",
      "desc": "AI機能と音声認識の通信を止める",
      "evidence": "tako.tiktokv.com 3件、speech.tiktokv.com 2件",
      "id": "feat_tako",
      "name": "Tako（AI）・音声認識",
      "presets": [
        "focus",
        "max"
      ]
    },
    {
      "blockHostContains": [
        "imapi-"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "ダイレクトメッセージが使えなくなる",
      "evidence": "imapi-16.tiktokv.com 1件",
      "id": "feat_im",
      "name": "DM通信（imapi）",
      "presets": [
        "max"
      ]
    },
    {
      "blockHosts": [
        "inapp.tiktokv.com"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "外部リンク・キャンペーン画面に影響する可能性",
      "evidence": "inapp.tiktokv.com 68件",
      "id": "feat_inapp",
      "name": "アプリ内Web（inapp.tiktokv.com）",
      "presets": [
        "max"
      ],
      "unverified": true
    },
    {
      "blockPaths": [
        "/tiktok/feed/nearby",
        "/tiktok/nearby/",
        "/aweme/v1/hot/local/list",
        "/aweme/v1/nearby",
        "/tiktok/v1/nearby"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "地域タブ（県名など）のnearby feed・地域一覧を止める。おすすめは残す",
      "evidence": "stringsに /tiktok/feed/nearby/ 等実在",
      "id": "feat_nearby",
      "name": "地域タブ（県名など）通信",
      "presets": [
        "max"
      ]
    },
    {
      "blockPaths": [
        "mini_drama",
        "/paidcontent/drama/",
        "/aweme/v1/search/drama/"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "ミニドラマ（paid_content/mini_drama系）の通信を止める",
      "evidence": "stringsに mini_drama 系パス実在",
      "id": "feat_drama",
      "name": "ミニドラマ通信",
      "presets": [
        "max"
      ]
    },
    {
      "blockPaths": [
        "/aweme/v1/discover",
        "/aweme/v2/discover",
        "/discover/trending",
        "/search/trending",
        "/aweme/v1/search/asset_trending_list",
        "/aweme/v1/hot/",
        "/tiktok/discover"
      ],
      "cat": "feature",
      "danger": "medium",
      "desc": "トレンド（発見タブ一覧）の取得を止める。検索自体は残す",
      "evidence": "stringsに discover/hot/search 系パス実在",
      "id": "feat_trend",
      "name": "トレンド（発見タブ一覧）通信",
      "presets": [
        "max"
      ]
    },
    {
      "cat": "startup_front",
      "danger": "medium",
      "desc": "起動直後のAPM計測・起動ログ・SafeAssert初期化と、前景遷移時のAPM状態追跡を止める。計測が欠落する",
      "evidence": "48.1.0解析（launch36件＋ライフサイクル29件棚卸し）。TTKAsyncPrepareAPMTaskはlaunch内唯一runInMainThread明示。全入口void確認。実機未確認",
      "id": "front_metrics",
      "name": "起動計測停止",
      "noop": [
        {
          "classes": [
            "AWELogDidFinishLaunchBeginTask"
          ],
          "selectors": [
            "execute"
          ]
        },
        {
          "classes": [
            "TTKAsyncPrepareAPMTask"
          ],
          "selectors": [
            "execute"
          ]
        },
        {
          "classes": [
            "AWEAPMInitTask"
          ],
          "selectors": [
            "execute"
          ]
        },
        {
          "classes": [
            "AWESafeAssertInitTask"
          ],
          "selectors": [
            "execute"
          ]
        },
        {
          "classes": [
            "AWELaunchTrackerModule"
          ],
          "selectors": [
            "onAppDidBecomeActive"
          ]
        },
        {
          "classes": [
            "AWEAPMInitTaskAppLifeCycleObserver"
          ],
          "selectors": [
            "onAppDidDetermineBackgroundLaunch",
            "onAppWillConnectToSession"
          ]
        },
        {
          "classes": [
            "TTKAPMLifecycleStatusTrackModule"
          ],
          "selectors": [
            "onAppDidBecomeActive",
            "onAppDidEnterBackground",
            "onAppDidReceiveMemoryWarning",
            "onAppWillEnterForeground",
            "onAppWillResignActive",
            "onAppWillTerminate"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "startup_front",
      "danger": "medium",
      "desc": "Cast・EC計測・Studio・Live背景判定・VersionManagerの状態遷移handlerを止める。各機能の初回表示や前景復帰時の更新が遅れる／欠ける可能性",
      "evidence": "48.1.0解析でfocus判定。全入口void確認（ECのBOOL戻り値onHandleAppOpenUrlは対象外）。実機未確認",
      "id": "front_focus",
      "name": "起動前半focus停止",
      "noop": [
        {
          "classes": [
            "TTKCastAppLifeCycleManager"
          ],
          "selectors": [
            "onAppDidBecomeActive",
            "onAppDidEnterBackground",
            "onAppWillResignActive",
            "onAppWillTerminate"
          ]
        },
        {
          "classes": [
            "TTKECLifeCycleModule"
          ],
          "selectors": [
            "onAppDidBecomeActive",
            "onAppWillResignActive"
          ]
        },
        {
          "classes": [
            "AWEStudioModule"
          ],
          "selectors": [
            "onAppDidBecomeActive",
            "onAppDidEnterBackground",
            "onAppWillEnterForeground",
            "onAppWillResignActive"
          ]
        },
        {
          "classes": [
            "TTKLiveLaunchLifeCycle"
          ],
          "selectors": [
            "onAppDidDetermineBackgroundLaunch"
          ]
        },
        {
          "classes": [
            "AWEVersionManagerModule"
          ],
          "selectors": [
            "onAppWillEnterForeground"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "startup_front",
      "danger": "medium",
      "desc": "冷間起動時のMixMall先読みとlandingポーリング、請求フロー情報の先取得を止める。Shop初回表示が遅くなる可能性",
      "evidence": "48.1.0フィード外先読み解析でfocus判定。全入口void確認。実機未確認",
      "id": "front_shop_preload",
      "name": "Shop先読み停止",
      "noop": [
        {
          "classes": [
            "TTKECMixMallPreloader"
          ],
          "selectors": [
            "appDidFinishLaunch",
            "_startPreloadTasksIfNeeded"
          ]
        },
        {
          "classes": [
            "TTKECMixMallPreloaderV2"
          ],
          "selectors": [
            "appDidFinishLaunch",
            "p_startTasks:scene:"
          ]
        },
        {
          "classes": [
            "TTKECMallDefaultLandingDecisionMaker"
          ],
          "selectors": [
            "startPollingRequestTimerIfNeeded",
            "startPollingRequestTimer"
          ]
        },
        {
          "classes": [
            "TTKECBuyerManager"
          ],
          "selectors": [
            "requestBillFlowTypeInfo"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "startup_front",
      "danger": "medium",
      "desc": "feedReady時のTopLive部屋データ・フォロー関係・skylight先読みと視聴コンテナ事前生成を止める。Live初回表示が遅くなる可能性",
      "evidence": "48.1.0フィード外先読み解析でfocus判定。全入口void確認。実機未確認",
      "id": "front_live_preload",
      "name": "Live先読み停止",
      "noop": [
        {
          "classes": [
            "GBLToplivePrefrechLaunchTask"
          ],
          "selectors": [
            "excute"
          ]
        },
        {
          "classes": [
            "GBLNewToplivePreloadTask"
          ],
          "selectors": [
            "excute"
          ]
        },
        {
          "classes": [
            "GBLToplivePrefetchStrategyManager"
          ],
          "selectors": [
            "start"
          ]
        },
        {
          "classes": [
            "IESLiveMTLaunchTaskFollowingRelationshipPreload"
          ],
          "selectors": [
            "excute"
          ]
        },
        {
          "classes": [
            "TTKLiveLaunchTaskAudiencePreload"
          ],
          "selectors": [
            "excute"
          ]
        },
        {
          "classes": [
            "GBLAudiencePreloadManager"
          ],
          "selectors": [
            "start",
            "preloadAudienceContainerIfNeededWhileColdLaunching",
            "preLoadAnimations"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "startup_front",
      "danger": "medium",
      "desc": "受信箱入口リスト・入口画像・IM snapshotの先読みを止める。バッジとpush長接続には触れない。受信箱初回表示が遅くなる可能性",
      "evidence": "48.1.0フィード外先読み解析。IM初期化全体・バッジ・push長接続の入口は含まない。全入口void確認。実機未確認",
      "id": "front_inbox_preload",
      "name": "受信箱／IM先読み停止",
      "noop": [
        {
          "classes": [
            "TTKInboxPreloadManager"
          ],
          "selectors": [
            "preloadEntranceList",
            "optimizedRequestEntranceList",
            "prefetchImages",
            "preloadDiskCacheIfNeeded"
          ]
        },
        {
          "classes": [
            "AWEIMInboxSnapshotDataController"
          ],
          "selectors": [
            "fetchSnapshotIfNeeded"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "WebViewの先読み・事前接続を止める。初回WebView表示が遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータでクラス・セレクタ・型（void、completionなし）実在確認。実機効果は未計測",
      "id": "pre_webview",
      "name": "WebView先読み停止",
      "noop": [
        {
          "classes": [
            "AWEWebViewPreloadManager"
          ],
          "selectors": [
            "preloadWithModelListIfNeeded:scene:",
            "setupWebViewPreloadWithModelIfNeeded:"
          ]
        },
        {
          "classes": [
            "BDWebViewPreloadManager"
          ],
          "selectors": [
            "useHighLevelQueueToPreload:preconnectModels:"
          ]
        }
      ],
      "presets": [
        "safe",
        "focus",
        "max"
      ],
      "unverified": true
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "広告カード・広告Lynxの先読みを止める。表示時に読み込むため広告表示が遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータでクラス・セレクタ・型（void、completionなし）実在確認。実機効果は未計測",
      "id": "pre_ad",
      "name": "広告先読み停止",
      "noop": [
        {
          "classes": [
            "AWEAdCardPreloadManager"
          ],
          "selectors": [
            "preloadAdCardWithModelIfNeeded:"
          ]
        },
        {
          "classes": [
            "AWEAdLynxGurdPreloadManager"
          ],
          "selectors": [
            "preloadWithInfos:"
          ]
        }
      ],
      "presets": [
        "safe",
        "focus",
        "max"
      ],
      "unverified": true
    },
    {
      "cat": "preload",
      "danger": "low",
      "desc": "音楽プレーヤーと撮影widgetの先読みを止める。初回利用が遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータでクラス・セレクタ・型（void、completionなし）実在確認。実機効果は未計測",
      "id": "pre_misc",
      "name": "音楽・撮影先読み停止",
      "noop": [
        {
          "classes": [
            "AWEMusicPreloader"
          ],
          "selectors": [
            "preloadMusicPlayerModel:",
            "preloadMusicPlayerModel:preloadSize:"
          ]
        },
        {
          "classes": [
            "ACCShootWidgetPreloader"
          ],
          "selectors": [
            "onFeedDidReady:"
          ]
        }
      ],
      "presets": [
        "safe",
        "focus",
        "max"
      ],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "low",
      "desc": "実験的。WebViewの事前接続と長尺動画通知WebViewの先読みを止める。初回WebView表示が遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータでクラス・セレクタ・型（void、completionなし）実在確認。実機未確認",
      "id": "exp_webview_preconnect",
      "name": "WebView事前接続停止（追加）",
      "noop": [
        {
          "classes": [
            "BDWebViewPreloadManager"
          ],
          "selectors": [
            "_preconnectWithModels:"
          ]
        },
        {
          "classes": [
            "TTKLongVideoNoticeWebviewPreload"
          ],
          "selectors": [
            "execute"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "low",
      "desc": "実験的。起動時のshort-to-long URL変換の事前取得を止める。短縮URLからの起動・遷移が遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータでクラス・セレクタ・型（void、completionなし）実在確認。実機未確認",
      "id": "exp_short2long",
      "name": "短縮URL事前取得停止",
      "noop": [
        {
          "classes": [
            "AWEExternalRouterShort2LongStartupPrefetchTask"
          ],
          "selectors": [
            "onAppDidUpdateLaunchOptions",
            "execute"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "medium",
      "desc": "実験的。起動完了後のVM／ストレージ／LD先読みを止める。初回アクセスが遅くなる可能性",
      "evidence": "48.1.0 ObjCメタデータで+execute等の実在・void確認。launchCompletionブートタスク。実機未確認",
      "id": "exp_vm_preload",
      "name": "VM・ストレージ先読み停止",
      "noop": [
        {
          "classes": [
            "TTKBootVMPreloadTask"
          ],
          "selectors": [
            "execute",
            "setupStoragePreload",
            "try2StartLDPreload"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "medium",
      "desc": "実験的。フィード表示後に走る発見・写真テキスト素材・エフェクト予測・Widget・TVログイン・オンデバイスAI・Playable・IM連絡先の初期化を止める。各機能の初回表示が遅くなる／欠ける可能性",
      "evidence": "48.1.0 ObjCメタデータで各+execute実在・void確認。feedReadyブートタスク8件。実機未確認",
      "id": "exp_boot_feedready",
      "name": "起動後タスク停止（feedReady系）",
      "noop": [
        {
          "classes": [
            "TTKExploreBootTask",
            "TTKPhotoTextResourcePreloadTask",
            "TTKFWHCEffectPredictionWarmupTask",
            "TikTokWidgetCenterBootTask",
            "TTKTVLoginServiceTask",
            "TTKOnDeviceAIBootTask",
            "TTKPlayableBootTask",
            "TTKIMContactBootTask"
          ],
          "selectors": [
            "execute"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "medium",
      "desc": "実験的。起動完了後に走るGurdダウンロード・検索・Studio・音声設定・Gecko・デジタルウェルビーイング・Roma SDK・NUR・Coinログイン等の初期化を止める。各機能の初回表示や設定・素材取得が遅れる／欠ける可能性",
      "evidence": "48.1.0 ObjCメタデータで各+execute実在・void確認。launchCompletionブートタスク10件。実機未確認",
      "id": "exp_boot_completion",
      "name": "起動後タスク停止（completion系）",
      "noop": [
        {
          "classes": [
            "AWEGurdDownloadPostLaunchExpTask",
            "AWESearchPostLaunchInitTask",
            "AWEStudioPostLaunchInitTask",
            "TTKAudioPlayerConfigurationPostLaunchTask",
            "TikTokGeckoPostLaunchTask",
            "AWESearchActiveInternalPackageTask",
            "TTKDigitalWellbeingSettingInitTask",
            "TikTokRomaSDKBootTask",
            "TTKNURBootTask",
            "TTKCoinLoginBootTask"
          ],
          "selectors": [
            "execute"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "low",
      "desc": "実験的。流入計測SDK AppsFlyerの開始を止める。計測・送信リトライが無くなる。広告経由のディープリンク計測が止まる可能性",
      "evidence": "48.1.0 ObjCメタデータで3入口とも実在・void・completionなし・+loadなし確認。APK解析では同意ゲート付き遅延開始で未開始状態は想定内。実機未確認",
      "id": "exp_appsflyer",
      "name": "AppsFlyer停止",
      "noop": [
        {
          "classes": [
            "AWEAppsflyerTracker"
          ],
          "selectors": [
            "startAppsflyer",
            "startAppsflyerWithDelay"
          ]
        },
        {
          "classes": [
            "AppsFlyerLib"
          ],
          "selectors": [
            "start"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    },
    {
      "cat": "experimental",
      "danger": "medium",
      "desc": "実験的。Facebook SDKの初期化を止める。Meta広告の計測・設定取得が無くなる。Facebook共有・ログイン連携に影響する可能性",
      "evidence": "48.1.0 ObjCメタデータで入口実在・void・completionなし確認。APK解析ではMeta deferred deep link計測が主目的。実機未確認",
      "id": "exp_fbsdk_init",
      "name": "FBSDK初期化停止",
      "noop": [
        {
          "classes": [
            "FBSDKApplicationDelegate"
          ],
          "selectors": [
            "initializeSDK"
          ]
        }
      ],
      "presets": [],
      "unverified": true
    }
  ],
  "neverBlock": {
    "hosts": [
      "ibyteimg.com",
      "byteimg.com",
      "tiktokcdn.com",
      "tiktokcdn-us.com",
      "api.tiktokv.com",
      "webcast.tiktokv.com",
      "webcast-va.tiktokv.com",
      "webcast-useast1a.tiktokv.com",
      "webcast-mp-sg.tiktokv.com"
    ],
    "note": "おすすめ・ライブ・プロフィールに必要なため対象外（dylib側でも保護）",
    "paths": [
      "/aweme/v2/feed",
      "/service/2/device_register",
      "/service/2/dsign"
    ]
  },
  "note": "TikTok 48.1.0 strings解析に基づく候補。danger: low/medium/high。presets: safe=安全軽量, focus=おすすめ視聴特化, max=最大軽量・実験的。unverified=trueは実機未確認。experimental（実験的な実装）とstartup_front（起動前半の処理）はプリセット対象外・デフォルトOFF。",
  "version": 1
};
