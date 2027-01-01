// TikTokLiteTweakTheme — B案「TikTokダーク風」
// アカウントタブ長押しで開く TikPatch 設定メニュー（ルート＋子画面）の見た目を
// まるごと差し替えるテーマ dylib。機能・遷移・保存は既存 Core/UI dylib のまま。
//
// 仕組み: 既存クラス (TLSettingsViewController 他) の表示系メソッドだけを
// swizzle し、didSelect 等の動作系には触らない。UI dylib が後からフックを
// 被せてきた場合に備え、viewWillAppear のたびに cell メソッドの IMP を
// 点検して必要なら再び最上位に被せ直す。
//
// SDK ヘッダなしでビルドするため、使う UIKit/Foundation の宣言だけを
// ここに最小限書いている (clang -target arm64-apple-ios15.0)。

typedef double CGFloat;
typedef signed char BOOL;
#define YES ((BOOL)1)
#define NO ((BOOL)0)
#define nil ((id)0)
typedef long NSInteger;
typedef unsigned long NSUInteger;
typedef struct { CGFloat x, y; } CGPoint;
typedef struct { CGFloat width, height; } CGSize;
typedef struct { CGPoint origin; CGSize size; } CGRect;
typedef struct { CGFloat top, left, bottom, right; } UIEdgeInsets;
static inline CGRect CGRectMake(CGFloat x, CGFloat y, CGFloat w, CGFloat h) {
    CGRect r; r.origin.x = x; r.origin.y = y; r.size.width = w; r.size.height = h; return r;
}

@class NSString, NSArray, NSDictionary, UIColor, UIFont, UIImage, UIView, UILabel,
       UITableView, UITableViewCell, UIViewController, UINavigationController,
       UINavigationItem, UINavigationBar, UIBarButtonItem, UISwitch,
       UISegmentedControl, CALayer, NSIndexPath;

@interface NSObject
+ (id)alloc;
- (id)init;
- (BOOL)respondsToSelector:(SEL)s;
- (id)performSelector:(SEL)s;
@end
@interface NSString : NSObject
- (NSUInteger)length;
- (BOOL)containsString:(NSString *)s;
- (BOOL)isEqualToString:(NSString *)s;
- (NSString *)substringFromIndex:(NSUInteger)i;
- (unsigned short)characterAtIndex:(NSUInteger)i;
@end
@interface NSArray : NSObject
- (NSUInteger)count;
- (id)objectAtIndex:(NSUInteger)i;
@end
@interface NSIndexPath : NSObject
- (NSInteger)section;
- (NSInteger)row;
@end
@interface UIColor : NSObject
+ (UIColor *)colorWithRed:(CGFloat)r green:(CGFloat)g blue:(CGFloat)b alpha:(CGFloat)a;
+ (UIColor *)whiteColor;
+ (UIColor *)blackColor;
+ (UIColor *)clearColor;
- (void *)CGColor;
@end
@interface UIFont : NSObject
+ (UIFont *)systemFontOfSize:(CGFloat)s weight:(CGFloat)w;
@end
@interface UIImage : NSObject
+ (UIImage *)systemImageNamed:(NSString *)name;
- (UIImage *)imageWithRenderingMode:(NSInteger)m;
@end
@interface CALayer : NSObject
- (void)setCornerRadius:(CGFloat)r;
- (void)setMasksToBounds:(BOOL)b;
- (void)setBorderWidth:(CGFloat)w;
- (void)setBorderColor:(void *)c;
- (void)setFrame:(CGRect)f;
- (void)addSublayer:(CALayer *)l;
- (void)insertSublayer:(CALayer *)l atIndex:(unsigned)i;
@end
@interface CAGradientLayer : CALayer
+ (id)layer;
- (void)setColors:(NSArray *)c;
- (void)setStartPoint:(CGPoint)p;
- (void)setEndPoint:(CGPoint)p;
@end
@interface UIView : NSObject
- (id)initWithFrame:(CGRect)f;
- (CGRect)frame;
- (void)setFrame:(CGRect)f;
- (CGRect)bounds;
- (void)setBackgroundColor:(UIColor *)c;
- (UIColor *)backgroundColor;
- (CALayer *)layer;
- (void)addSubview:(UIView *)v;
- (NSArray *)subviews;
- (void)removeFromSuperview;
- (void)setTag:(NSInteger)t;
- (NSInteger)tag;
- (void)setAlpha:(CGFloat)a;
- (void)setTintColor:(UIColor *)c;
- (void)setClipsToBounds:(BOOL)b;
- (void)setAutoresizingMask:(NSUInteger)m;
- (void)setUserInteractionEnabled:(BOOL)b;
- (UIView *)viewWithTag:(NSInteger)t;
@end
@interface UILabel : UIView
- (void)setText:(NSString *)t;
- (NSString *)text;
- (void)setFont:(UIFont *)f;
- (UIFont *)font;
- (void)setTextColor:(UIColor *)c;
- (void)setNumberOfLines:(NSInteger)n;
- (void)setTextAlignment:(NSInteger)a;
- (void)sizeToFit;
@end
@interface UIImageView : UIView
- (id)initWithImage:(UIImage *)i;
- (void)setContentMode:(NSInteger)m;
@end
@interface UISwitch : UIView
- (void)setOnTintColor:(UIColor *)c;
@end
@interface UISegmentedControl : UIView
- (void)setSelectedSegmentTintColor:(UIColor *)c;
@end
@interface UITableViewCell : UIView
- (UIView *)contentView;
- (UILabel *)textLabel;
- (UILabel *)detailTextLabel;
- (UIImageView *)imageView;
- (void)setAccessoryType:(NSInteger)t;
- (void)setAccessoryView:(UIView *)v;
- (UIView *)accessoryView;
- (void)setSelectionStyle:(NSInteger)s;
- (void)setSelectedBackgroundView:(UIView *)v;
@end
@interface UITableViewHeaderFooterView : UIView
- (UILabel *)textLabel;
- (UIView *)contentView;
- (void)setBackgroundView:(UIView *)v;
@end
@interface UITableView : UIView
- (void)setSeparatorStyle:(NSInteger)s;
- (void)setSeparatorColor:(UIColor *)c;
- (void)setSeparatorInset:(UIEdgeInsets)i;
- (void)setRowHeight:(CGFloat)h;
- (void)setTableHeaderView:(UIView *)v;
- (UIView *)tableHeaderView;
- (void)setContentInset:(UIEdgeInsets)i;
- (void)reloadData;
@end
@interface UINavigationItem : NSObject
- (void)setTitle:(NSString *)t;
- (NSString *)title;
- (UIBarButtonItem *)leftBarButtonItem;
- (UIBarButtonItem *)rightBarButtonItem;
- (void)setRightBarButtonItem:(UIBarButtonItem *)b;
@end
@interface UINavigationBarAppearance : NSObject
- (id)init;
- (void)configureWithOpaqueBackground;
- (void)setBackgroundColor:(UIColor *)c;
- (void)setTitleTextAttributes:(NSDictionary *)a;
- (void)setShadowColor:(UIColor *)c;
@end
@interface UINavigationBar : UIView
- (void)setStandardAppearance:(UINavigationBarAppearance *)a;
- (void)setScrollEdgeAppearance:(UINavigationBarAppearance *)a;
- (void)setCompactAppearance:(UINavigationBarAppearance *)a;
@end
@interface UIViewController : NSObject
- (UIView *)view;
- (UINavigationItem *)navigationItem;
- (UINavigationController *)navigationController;
- (NSString *)title;
- (void)setTitle:(NSString *)t;
- (void)dismissViewControllerAnimated:(BOOL)a completion:(id)c;
@end
@interface UINavigationController : UIViewController
- (UINavigationBar *)navigationBar;
@end
@interface UIBarButtonItem : NSObject
- (id)initWithImage:(UIImage *)i style:(NSInteger)s target:(id)t action:(SEL)a;
- (void)setTintColor:(UIColor *)c;
@end
@interface NSDictionary : NSObject
+ (NSDictionary *)dictionaryWithObjects:(__unsafe_unretained id *)o forKeys:(__unsafe_unretained id *)k count:(NSUInteger)n;
@end
@interface UIScreen : NSObject
+ (UIScreen *)mainScreen;
- (CGRect)bounds;
@end

// ---- runtime ----
typedef struct objc_class *Class;
typedef struct objc_selector *SEL;
typedef id (*IMP)(id, SEL, ...);
Class objc_getClass(const char *name);
SEL sel_registerName(const char *name);
const char *sel_getName(SEL s);
void *class_getInstanceMethod(Class c, SEL s);
IMP method_getImplementation(void *m);
IMP method_setImplementation(void *m, IMP imp);
BOOL class_addMethod(Class c, SEL s, IMP imp, const char *types);
Class object_getClass(id obj);
const char *class_getName(Class c);
void objc_setAssociatedObject(id obj, const void *key, id value, NSInteger policy);
id objc_getAssociatedObject(id obj, const void *key);
id objc_msgSend(id self, SEL op, ...);
void NSLog(NSString *format, ...);
typedef void *dispatch_queue_t;
dispatch_queue_t dispatch_get_main_queue(void);
void dispatch_after(long long when, dispatch_queue_t q, id block);
long long dispatch_time(long long base, long long delta);
#define DISPATCH_TIME_NOW 0LL
#define NSEC_PER_SEC 1000000000LL

// ---- palette (B案) ----
static UIColor *TLBg(void)      { return [UIColor colorWithRed:0.039 green:0.039 blue:0.047 alpha:1]; } // #0A0A0C
static UIColor *TLCard(void)    { return [UIColor colorWithRed:0.090 green:0.090 blue:0.106 alpha:1]; } // #17171B
static UIColor *TLCard2(void)   { return [UIColor colorWithRed:0.071 green:0.071 blue:0.086 alpha:1]; } // #121216
static UIColor *TLBorder(void)  { return [UIColor colorWithRed:0.149 green:0.149 blue:0.173 alpha:1]; } // #26262C
static UIColor *TLSub(void)     { return [UIColor colorWithRed:0.557 green:0.557 blue:0.588 alpha:1]; } // #8E8E96
static UIColor *TLRed(void)     { return [UIColor colorWithRed:0.996 green:0.176 blue:0.333 alpha:1]; } // #FE2C55
static UIColor *TLCyan(void)    { return [UIColor colorWithRed:0.145 green:0.957 blue:0.933 alpha:1]; } // #25F4EE
static UIColor *TLGreen(void)   { return [UIColor colorWithRed:0.188 green:0.820 blue:0.345 alpha:1]; }
static UIColor *TLOrange(void)  { return [UIColor colorWithRed:1.0   green:0.624 blue:0.039 alpha:1]; }
static UIColor *TLGrayTile(void){ return [UIColor colorWithRed:0.282 green:0.282 blue:0.310 alpha:1]; }

#define TLFont(s, w) [UIFont systemFontOfSize:(s) weight:(w)]
#define TLWeightRegular 0.0
#define TLWeightMedium 0.23
#define TLWeightSemibold 0.3
#define TLWeightBold 0.4

// ---- orig IMP storage ----
static IMP TLOrig[64];
static Class TLOrigCls[64];
static SEL TLOrigSel[64];
static int TLOrigCount = 0;
static void TLStoreOrig(Class c, SEL s, IMP imp) {
    for (int i = 0; i < TLOrigCount; i++)
        if (TLOrigCls[i] == c && TLOrigSel[i] == s) { TLOrig[i] = imp; return; }
    if (TLOrigCount < 64) {
        TLOrigCls[TLOrigCount] = c; TLOrigSel[TLOrigCount] = s;
        TLOrig[TLOrigCount] = imp; TLOrigCount++;
    }
}
static IMP TLGetOrig(id self, SEL s) {
    Class c = object_getClass(self);
    // walk up: swizzle may have been installed on a superclass-named class
    for (int i = 0; i < TLOrigCount; i++)
        if (TLOrigSel[i] == s && TLOrigCls[i] == c) return TLOrig[i];
    for (int i = 0; i < TLOrigCount; i++)
        if (TLOrigSel[i] == s) {
            // match by class name of self or any stored class with same sel
            // (each selector is only swizzled with per-class IMPs; prefer exact above)
        }
    return 0;
}
// per-class orig lookup by explicit class (used where self's class is known)
static IMP TLOrigFor(Class c, SEL s) {
    for (int i = 0; i < TLOrigCount; i++)
        if (TLOrigCls[i] == c && TLOrigSel[i] == s) return TLOrig[i];
    return 0;
}

// Install `imp` for sel on cls. Returns YES if now installed on top.
static BOOL TLSwizzle(Class cls, SEL sel, IMP imp, const char *types) {
    if (!cls) return NO;
    void *m = class_getInstanceMethod(cls, sel);
    if (!m) {
        if (class_addMethod(cls, sel, imp, types)) { TLStoreOrig(cls, sel, 0); return YES; }
        return NO;
    }
    IMP cur = method_getImplementation(m);
    if (cur == imp) return YES;
    // Only replace if the method is defined on cls itself or inherited:
    // class_addMethod first so we don't mutate a superclass shared with TikTok.
    if (class_addMethod(cls, sel, imp, types)) { TLStoreOrig(cls, sel, cur); return YES; }
    TLStoreOrig(cls, sel, cur);
    method_setImplementation(m, imp);
    return YES;
}

// ---- helpers ----
static BOOL TLIsKind(id obj, const char *name) {
    Class c = objc_getClass(name);
    if (!c || !obj) return NO;
    SEL s = sel_registerName("isKindOfClass:");
    BOOL (*fn)(id, SEL, Class) = (BOOL (*)(id, SEL, Class))objc_msgSend;
    return fn(obj, s, c);
}
static UITableView *TLTableOf(UIViewController *vc) {
    SEL s = sel_registerName("tableView");
    if ([vc respondsToSelector:s]) {
        id t = objc_msgSend(vc, s);
        if (t) return t;
    }
    // search subviews
    NSArray *subs = [[vc view] subviews];
    for (NSUInteger i = 0; i < [subs count]; i++) {
        id v = [subs objectAtIndex:i];
        if (TLIsKind(v, "UITableView")) return v;
    }
    return nil;
}
static void TLStyleNav(UIViewController *vc) {
    UINavigationController *nav = [vc navigationController];
    if (!nav) return;
    UINavigationBar *bar = [nav navigationBar];
    UINavigationBarAppearance *ap = [[UINavigationBarAppearance alloc] init];
    [ap configureWithOpaqueBackground];
    [ap setBackgroundColor:TLBg()];
    [ap setShadowColor:[UIColor clearColor]];
    __unsafe_unretained id keys[2] = { @"NSFont", @"NSColor" };
    __unsafe_unretained id vals[2] = { TLFont(17, TLWeightSemibold), [UIColor whiteColor] };
    // NSFontAttributeName / NSForegroundColorAttributeName raw values
    keys[0] = @"NSFont"; keys[1] = @"NSColor";
    [ap setTitleTextAttributes:[NSDictionary dictionaryWithObjects:vals forKeys:keys count:2]];
    [bar setStandardAppearance:ap];
    [bar setScrollEdgeAppearance:ap];
    [bar setCompactAppearance:ap];
    [bar setTintColor:[UIColor whiteColor]];
    [bar setBackgroundColor:TLBg()];
}
static NSString *TLStripLeadingEmoji(NSString *t) {
    if (!t) return t;
    NSUInteger i = 0, n = [t length];
    while (i < n) {
        unsigned short ch = [t characterAtIndex:i];
        BOOL drop = (ch == 0x2601 || ch == 0x23F1 || ch == 0x2B07 || ch == 0x2713 ||
                     ch == 0x25CB || ch == 0x25A6 || ch == 0xFE0F ||
                     ch == 0x20 || ch == 0x3000 || (ch >= 0xD800 && ch <= 0xDFFF));
        if (!drop) break;
        i++;
    }
    if (i == 0 || i >= n) return t;
    return [t substringFromIndex:i];
}
static void TLStyleSwitchesAndLabels(UIView *root, BOOL inCell) {
    NSArray *subs = [root subviews];
    for (NSUInteger i = 0; i < [subs count]; i++) {
        UIView *v = [subs objectAtIndex:i];
        if (TLIsKind(v, "UISwitch")) {
            [(UISwitch *)v setOnTintColor:TLRed()];
        } else if (TLIsKind(v, "UISegmentedControl")) {
            [(UISegmentedControl *)v setSelectedSegmentTintColor:TLRed()];
            [v setBackgroundColor:TLCard()];
        } else if (TLIsKind(v, "UILabel")) {
            UILabel *l = (UILabel *)v;
            NSString *t = [l text];
            if (t && [t length]) [l setText:TLStripLeadingEmoji(t)];
            if (!inCell) [l setTextColor:[UIColor whiteColor]];
        }
        TLStyleSwitchesAndLabels(v, inCell);
    }
}

// ---- root menu (TLSettingsViewController) ----
static char TLHeroKey;
static UIView *TLMakeHero(CGFloat width) {
    UIView *hero = [[UIView alloc] initWithFrame:CGRectMake(0, 0, width, 148)];
    [hero setTag:9910];
    [hero setBackgroundColor:TLBg()];
    [hero setClipsToBounds:YES];
    CAGradientLayer *g = [CAGradientLayer layer];
    [g setFrame:CGRectMake(0, 0, width, 148)];
    __unsafe_unretained id cols[3] = {
        (id)[[UIColor colorWithRed:0.145 green:0.957 blue:0.933 alpha:0.20] CGColor],
        (id)[[UIColor colorWithRed:0.039 green:0.039 blue:0.047 alpha:0.0] CGColor],
        (id)[[UIColor colorWithRed:0.996 green:0.176 blue:0.333 alpha:0.26] CGColor],
    };
    // NSArray literal without Foundation headers: build via class method
    SEL arrSel = sel_registerName("arrayWithObjects:count:");
    id arr = ((id (*)(id, SEL, __unsafe_unretained id *, NSUInteger))objc_msgSend)(
        (id)objc_getClass("NSArray"), arrSel, cols, 3);
    [g setColors:arr];
    CGPoint sp = {0, 0}, ep = {1, 1};
    [g setStartPoint:sp];
    [g setEndPoint:ep];
    [[hero layer] addSublayer:g];

    UILabel *title = [[UILabel alloc] initWithFrame:CGRectMake(20, 26, width - 40, 36)];
    [title setText:@"TikPatch"];
    [title setFont:TLFont(30, TLWeightBold)];
    [title setTextColor:[UIColor whiteColor]];
    [hero addSubview:title];

    UILabel *sub = [[UILabel alloc] initWithFrame:CGRectMake(20, 66, width - 40, 18)];
    [sub setText:@"機能 / 通信遮断 / 軽量化 / 最近保存 / データ"];
    [sub setFont:TLFont(12, TLWeightRegular)];
    [sub setTextColor:TLSub()];
    [hero addSubview:sub];

    const char *chips[3] = { "通信遮断", "軽量化", "最近保存" };
    CGFloat x = 20;
    for (int i = 0; i < 3; i++) {
        UILabel *chip = [[UILabel alloc] initWithFrame:CGRectMake(x, 98, 10, 26)];
        SEL strSel = sel_registerName("stringWithUTF8String:");
        NSString *txt = ((NSString *(*)(id, SEL, const char *))objc_msgSend)(
            (id)objc_getClass("NSString"), strSel, chips[i]);
        [chip setText:txt];
        [chip setFont:TLFont(11, TLWeightSemibold)];
        [chip setTextAlignment:1];
        [chip setTextColor:(i == 0 ? [UIColor blackColor] : [UIColor whiteColor])];
        [chip setBackgroundColor:(i == 0 ? TLRed() : TLCard())];
        [[chip layer] setCornerRadius:13];
        [[chip layer] setMasksToBounds:YES];
        [[chip layer] setBorderWidth:0.5];
        [[chip layer] setBorderColor:[TLBorder() CGColor]];
        [chip sizeToFit];
        CGRect f = [chip frame];
        f.origin.x = x; f.origin.y = 98;
        f.size.width += 24; f.size.height = 26;
        [chip setFrame:f];
        [hero addSubview:chip];
        x += f.size.width + 8;
    }
    return hero;
}
static void TLStyleRoot(UIViewController *vc) {
    [[vc view] setBackgroundColor:TLBg()];
    UITableView *tv = TLTableOf(vc);
    if (tv) {
        [tv setBackgroundColor:TLBg()];
        [tv setSeparatorStyle:0]; // none
        [tv setRowHeight:76];
        UIEdgeInsets in = {0, 0, 24, 0};
        [tv setContentInset:in];
        UIView *hdr = [tv tableHeaderView];
        if (!hdr || [hdr tag] != 9910) {
            CGFloat w = [tv bounds].size.width;
            if (w < 100) w = [[UIScreen mainScreen] bounds].size.width;
            [tv setTableHeaderView:TLMakeHero(w)];
        }
    }
    TLStyleNav(vc);
    [[vc navigationItem] setTitle:@"TikPatch"];
    [vc setTitle:@"TikPatch"];
    // close button if none
    UINavigationItem *item = [vc navigationItem];
    if (![item leftBarButtonItem] && ![item rightBarButtonItem]) {
        UIImage *img = [UIImage systemImageNamed:@"xmark.circle.fill"];
        UIBarButtonItem *b = [[UIBarButtonItem alloc] initWithImage:img style:0
                                                             target:vc
                                                             action:sel_registerName("tlThemeClose")];
        [b setTintColor:TLSub()];
        [item setRightBarButtonItem:b];
    }
}

static void TLThemeClose(id self, SEL _cmd) {
    SEL close = sel_registerName("tlClose");
    if ([self respondsToSelector:close]) { objc_msgSend(self, close); return; }
    [self dismissViewControllerAnimated:YES completion:nil];
}

static IMP TLRootCellIMP = 0;
static id TLRootCell(id self, SEL _cmd, UITableView *tv, NSIndexPath *ip);
static CGFloat TLRootHeight(id self, SEL _cmd, UITableView *tv, NSIndexPath *ip) {
    (void)self; (void)_cmd; (void)tv; (void)ip;
    return 76;
}
static void TLInstallRootCell(void); // fwd

static int TLDepthDidLoad = 0;
static void TLRootDidLoad(id self, SEL _cmd) {
    if (TLDepthDidLoad++ == 0) {
        IMP orig = TLOrigFor(object_getClass(self), _cmd);
        if (orig) ((void (*)(id, SEL))orig)(self, _cmd);
    }
    TLDepthDidLoad--;
    TLStyleRoot(self);
}
static int TLDepthRootAppear = 0;
static void TLRootWillAppear(id self, SEL _cmd, BOOL animated) {
    if (TLDepthRootAppear++ == 0) {
        IMP orig = TLOrigFor(object_getClass(self), _cmd);
        if (orig) ((void (*)(id, SEL, BOOL))orig)(self, _cmd, animated);
    }
    TLDepthRootAppear--;
    TLInstallRootCell(); // UI dylib が後から被せていたら取り戻す
    TLStyleRoot(self);
    UITableView *tv = TLTableOf(self);
    if (tv) [tv reloadData];
}

typedef struct { const char *key; const char *icon; const char *sub; int color; } TLItemInfo;
static const TLItemInfo TLItems[5] = {
    { "機能",     "slider.horizontal.3",    "再生速度・ダウンロード等の機能設定", 0 },
    { "通信遮断", "shield.slash",           "追加遮断のON/OFFと止めた回数",     1 },
    { "軽量化",   "bolt.fill",              "メモリ・キャッシュ対策",             2 },
    { "最近保存", "clock.arrow.circlepath", "動画・画像を各10件まで保持",         3 },
    { "データ",   "internaldrive.fill",     "サムネイルキャッシュの容量と削除",   4 },
};
static UIColor *TLTileColor(int i) {
    switch (i) {
        case 0: return TLRed();
        case 1: return TLCyan();
        case 2: return TLGreen();
        case 3: return TLOrange();
        default: return TLGrayTile();
    }
}
static NSString *TLStr(const char *s) {
    SEL sel = sel_registerName("stringWithUTF8String:");
    return ((NSString *(*)(id, SEL, const char *))objc_msgSend)(
        (id)objc_getClass("NSString"), sel, s);
}

static int TLDepthRootCell = 0;
static id TLRootCell(id self, SEL _cmd, UITableView *tv, NSIndexPath *ip) {
    IMP orig = TLOrigFor(object_getClass(self), _cmd);
    UITableViewCell *cell = nil;
    NSString *title = nil, *detail = nil;
    if (TLDepthRootCell > 0) {
        // 再入: UI側フックのorigが自分自身を指している。素のセルを返して断ち切る
        SEL dq = sel_registerName("dequeueReusableCellWithIdentifier:");
        cell = objc_msgSend(tv, dq, @"TLThemePlain");
        if (!cell) {
            Class cc = objc_getClass("UITableViewCell");
            id c = ((id (*)(id, SEL))objc_msgSend)((id)cc, sel_registerName("alloc"));
            SEL initSel = sel_registerName("initWithStyle:reuseIdentifier:");
            cell = ((id (*)(id, SEL, NSInteger, id))objc_msgSend)(c, initSel, 1, @"TLThemePlain");
        }
        int r = (int)[ip row]; if (r < 0 || r > 4) r = 4;
        [[cell textLabel] setText:TLStr(TLItems[r].key)];
        return cell;
    }
    TLDepthRootCell++;
    if (orig) {
        cell = ((id (*)(id, SEL, id, id))orig)(self, _cmd, tv, ip);
        if (cell) {
            title = [[cell textLabel] text];
            detail = [[cell detailTextLabel] text];
        }
    }
    if (!cell) {
        SEL dq = sel_registerName("dequeueReusableCellWithIdentifier:");
        cell = objc_msgSend(tv, dq, @"TLThemeCell");
        if (!cell) {
            Class cc = objc_getClass("UITableViewCell");
            id c = ((id (*)(id, SEL))objc_msgSend)((id)cc, sel_registerName("alloc"));
            SEL initSel = sel_registerName("initWithStyle:reuseIdentifier:");
            cell = ((id (*)(id, SEL, NSInteger, id))objc_msgSend)(c, initSel, 1, @"TLThemeCell");
        }
    }
    // 項目の特定: 元タイトル優先、無ければ行番号
    int idx = (int)[ip row];
    if (idx < 0 || idx > 4) idx = 4;
    if (title && [title length]) {
        for (int i = 0; i < 5; i++)
            if ([title containsString:TLStr(TLItems[i].key)]) { idx = i; break; }
    } else {
        title = TLStr(TLItems[idx].key);
        if (idx == 4) title = @"データ管理";
    }
    title = TLStripLeadingEmoji(title);
    if (!detail || ![detail length] || [detail isEqualToString:title])
        detail = TLStr(TLItems[idx].sub);

    [cell setBackgroundColor:[UIColor clearColor]];
    [cell setAccessoryType:0];
    [cell setAccessoryView:nil];
    [cell setSelectionStyle:0];
    UIView *content = [cell contentView];
    [content setBackgroundColor:[UIColor clearColor]];
    NSArray *subs = [content subviews];
    for (NSUInteger i = 0; i < [subs count]; i++)
        [[subs objectAtIndex:i] removeFromSuperview];
    [[cell textLabel] setText:nil];
    [[cell detailTextLabel] setText:nil];

    CGFloat w = [tv bounds].size.width;
    if (w < 100) w = [[UIScreen mainScreen] bounds].size.width;
    UIView *card = [[UIView alloc] initWithFrame:CGRectMake(16, 5, w - 32, 66)];
    [card setTag:9911];
    [card setBackgroundColor:TLCard()];
    [[card layer] setCornerRadius:16];
    [[card layer] setMasksToBounds:YES];
    [[card layer] setBorderWidth:0.5];
    [[card layer] setBorderColor:[TLBorder() CGColor]];
    [card setAutoresizingMask:2]; // flexible width
    [card setUserInteractionEnabled:NO];
    [content addSubview:card];

    UIView *tile = [[UIView alloc] initWithFrame:CGRectMake(14, 14, 38, 38)];
    [tile setBackgroundColor:TLTileColor(idx)];
    [[tile layer] setCornerRadius:11];
    [[tile layer] setMasksToBounds:YES];
    [card addSubview:tile];
    UIImage *img = [UIImage systemImageNamed:TLStr(TLItems[idx].icon)];
    if (img) {
        img = [img imageWithRenderingMode:2]; // alwaysTemplate
        UIImageView *iv = [[UIImageView alloc] initWithImage:img];
        [iv setFrame:CGRectMake(9, 9, 20, 20)];
        [iv setContentMode:1]; // scaleAspectFit
        [iv setTintColor:(idx == 1 ? [UIColor blackColor] : [UIColor whiteColor])];
        [tile addSubview:iv];
    } else {
        UILabel *kl = [[UILabel alloc] initWithFrame:CGRectMake(0, 8, 38, 22)];
        [kl setText:[title substringFromIndex:0]];
        [kl setFont:TLFont(16, TLWeightBold)];
        [kl setTextAlignment:1];
        [kl setTextColor:[UIColor whiteColor]];
        [tile addSubview:kl];
    }

    UILabel *tl = [[UILabel alloc] initWithFrame:CGRectMake(66, 13, w - 32 - 66 - 36, 22)];
    [tl setText:title];
    [tl setFont:TLFont(16, TLWeightSemibold)];
    [tl setTextColor:[UIColor whiteColor]];
    [card addSubview:tl];

    UILabel *dl = [[UILabel alloc] initWithFrame:CGRectMake(66, 37, w - 32 - 66 - 36, 17)];
    [dl setText:detail];
    [dl setFont:TLFont(12, TLWeightRegular)];
    [dl setTextColor:TLSub()];
    [dl setNumberOfLines:1];
    [card addSubview:dl];

    UILabel *chev = [[UILabel alloc] initWithFrame:CGRectMake(w - 32 - 30, 22, 16, 22)];
    [chev setText:@"›"];
    [chev setFont:TLFont(20, TLWeightRegular)];
    [chev setTextColor:TLGrayTile()];
    [chev setTextAlignment:1];
    [card addSubview:chev];

    UIView *sel = [[UIView alloc] initWithFrame:CGRectMake(16, 5, w - 32, 66)];
    [sel setBackgroundColor:[UIColor colorWithRed:0.996 green:0.176 blue:0.333 alpha:0.16]];
    [[sel layer] setCornerRadius:16];
    [[sel layer] setMasksToBounds:YES];
    [cell setSelectedBackgroundView:sel];
    TLDepthRootCell--;
    return cell;
}

static void TLInstallRootCell(void) {
    Class cls = objc_getClass("TLSettingsViewController");
    if (!cls) return;
    TLSwizzle(cls, sel_registerName("tableView:cellForRowAtIndexPath:"),
              (IMP)TLRootCell, "@@:@@");
    TLSwizzle(cls, sel_registerName("tableView:heightForRowAtIndexPath:"),
              (IMP)TLRootHeight, "d@:@@");
    class_addMethod(cls, sel_registerName("tlThemeClose"), (IMP)TLThemeClose, "v@:");
}

// ---- child screens ----
static int TLDepthChildAppear = 0;
static void TLChildWillAppear(id self, SEL _cmd, BOOL animated) {
    if (TLDepthChildAppear++ == 0) {
        IMP orig = TLOrigFor(object_getClass(self), _cmd);
        if (orig) ((void (*)(id, SEL, BOOL))orig)(self, _cmd, animated);
    }
    TLDepthChildAppear--;
    [[self view] setBackgroundColor:TLBg()];
    UITableView *tv = TLTableOf(self);
    if (tv) {
        [tv setBackgroundColor:TLBg()];
        [tv setSeparatorColor:TLBorder()];
        UIEdgeInsets in = {0, 16, 0, 0};
        [tv setSeparatorInset:in];
    }
    TLStyleNav(self);
    TLStyleSwitchesAndLabels([self view], NO);
}
static void TLChildWillDisplayCell(id self, SEL _cmd, UITableView *tv,
                                   UITableViewCell *cell, NSIndexPath *ip) {
    IMP orig = TLOrigFor(object_getClass(self), _cmd);
    if (orig) ((void (*)(id, SEL, id, id, id))orig)(self, _cmd, tv, cell, ip);
    [cell setBackgroundColor:TLCard2()];
    [[cell contentView] setBackgroundColor:[UIColor clearColor]];
    UILabel *t = [cell textLabel];
    if (t) {
        [t setTextColor:[UIColor whiteColor]];
        [t setFont:TLFont(15, TLWeightRegular)];
        if ([t text]) [t setText:TLStripLeadingEmoji([t text])];
    }
    UILabel *d = [cell detailTextLabel];
    if (d) {
        [d setTextColor:TLSub()];
        [d setFont:TLFont(12, TLWeightRegular)];
    }
    if ([cell imageView]) [[cell imageView] setTintColor:TLCyan()];
    if ([cell accessoryView]) [[cell accessoryView] setTintColor:TLSub()];
    [cell setTintColor:TLRed()];
    UIView *sel = [[UIView alloc] initWithFrame:CGRectMake(0, 0, 10, 10)];
    [sel setBackgroundColor:[UIColor colorWithRed:0.122 green:0.122 blue:0.141 alpha:1]];
    [cell setSelectedBackgroundView:sel];
    TLStyleSwitchesAndLabels([cell contentView], YES);
}
static void TLStyleHeaderFooter(UIView *view) {
    if (!view) return;
    [view setBackgroundColor:TLBg()];
    if (TLIsKind(view, "UITableViewHeaderFooterView")) {
        UITableViewHeaderFooterView *h = (UITableViewHeaderFooterView *)view;
        [h setBackgroundView:nil];
        [[h contentView] setBackgroundColor:TLBg()];
        UILabel *t = [h textLabel];
        if (t) {
            [t setTextColor:TLSub()];
            [t setFont:TLFont(12, TLWeightSemibold)];
        }
    }
    TLStyleSwitchesAndLabels(view, YES);
}
static void TLChildWillDisplayHeader(id self, SEL _cmd, UITableView *tv,
                                     UIView *view, NSInteger section) {
    IMP orig = TLOrigFor(object_getClass(self), _cmd);
    if (orig) ((void (*)(id, SEL, id, id, NSInteger))orig)(self, _cmd, tv, view, section);
    TLStyleHeaderFooter(view);
}
static void TLChildWillDisplayFooter(id self, SEL _cmd, UITableView *tv,
                                     UIView *view, NSInteger section) {
    IMP orig = TLOrigFor(object_getClass(self), _cmd);
    if (orig) ((void (*)(id, SEL, id, id, NSInteger))orig)(self, _cmd, tv, view, section);
    TLStyleHeaderFooter(view);
}

// ---- install ----
static void TLInstall(void) {
    Class root = objc_getClass("TLSettingsViewController");
    if (root) {
        TLSwizzle(root, sel_registerName("viewDidLoad"), (IMP)TLRootDidLoad, "v@:");
        TLSwizzle(root, sel_registerName("viewWillAppear:"), (IMP)TLRootWillAppear, "v@:B");
        TLInstallRootCell();
        TLSwizzle(root, sel_registerName("tableView:willDisplayHeaderView:forSection:"),
                  (IMP)TLChildWillDisplayHeader, "v@:@@q");
        TLSwizzle(root, sel_registerName("tableView:willDisplayFooterView:forSection:"),
                  (IMP)TLChildWillDisplayFooter, "v@:@@q");
    }
    const char *children[5] = {
        "TLFeatureViewController", "TLBlockListViewController",
        "TLLiteViewController", "TLRecentViewController", "TLDataViewController",
    };
    for (int i = 0; i < 5; i++) {
        Class c = objc_getClass(children[i]);
        if (!c) continue;
        TLSwizzle(c, sel_registerName("viewWillAppear:"), (IMP)TLChildWillAppear, "v@:B");
        TLSwizzle(c, sel_registerName("tableView:willDisplayCell:forRowAtIndexPath:"),
                  (IMP)TLChildWillDisplayCell, "v@:@@@");
        TLSwizzle(c, sel_registerName("tableView:willDisplayHeaderView:forSection:"),
                  (IMP)TLChildWillDisplayHeader, "v@:@@q");
        TLSwizzle(c, sel_registerName("tableView:willDisplayFooterView:forSection:"),
                  (IMP)TLChildWillDisplayFooter, "v@:@@q");
    }
    NSLog(@"[TikPatchTheme] B dark theme installed");
}

__attribute__((constructor))
static void TLThemeInit(void) {
    TLInstall();
    // UI dylib のフック設置タイミング次第で被せ直しが必要なため遅延再点検
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 1 * NSEC_PER_SEC),
                   dispatch_get_main_queue(), ^{ TLInstall(); });
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 4 * NSEC_PER_SEC),
                   dispatch_get_main_queue(), ^{ TLInstall(); });
}
