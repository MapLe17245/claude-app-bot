// 景品のデータと、商店街・お客さんの絵
const PRIZES = {
  sea:    { k: '海', name: '海',       col: '#2f86e8', dark: '#1656a6', ink: '#fff', rule: '玉が浮く', big: '海がきた！', sub: '玉が浮く。穴は上へ！' },
  moon:   { k: '月', name: '月',       col: '#ffe98f', dark: '#d9b43c', ink: '#5b4300', rule: 'ふわふわ', big: '月がきた！', sub: '重さが3分の1。ふわふわ落ちる' },
  fes:    { k: '祭', name: '祭り',     col: '#ec4534', dark: '#a81d12', ink: '#fff', rule: '太鼓で跳ぶ', big: '祭りがきた！', sub: '太鼓がドンと鳴ると、玉がはねる' },
  cat:    { k: '猫', name: '巨大ねこ', col: '#9a6240', dark: '#633a22', ink: '#fff', rule: '手を出す', big: '巨大ねこがきた！', sub: 'すぐ手を出してくる' },
  tis:    { k: '紙', name: 'ティッシュ', col: '#ffffff', dark: '#bfc6cf', ink: '#58626e', rule: '', big: 'ティッシュ！', sub: 'いままでの異変をふきとった' },
  wind:   { k: '風', name: '台風',     col: '#43b463', dark: '#1f7a3b', ink: '#fff', rule: '▼が動く', big: '台風がきた！', sub: '玉が横に流れる。▼を追え！' },
  night:  { k: '夜', name: '夜',       col: '#6d4dcb', dark: '#3e2788', ink: '#fff', rule: '指で照らす', big: '夜がきた！', sub: 'まっくら。さわった所だけ見える' },
  spring: { k: '春', name: '春',       col: '#ff9fca', dark: '#d9608f', ink: '#7c1f48', rule: 'くっつく', big: '春がきた！', sub: '玉が恋をして、くっつきだす' },
  win:    { k: '冬', name: '冬',       col: '#a9e0f5', dark: '#4f9dc2', ink: '#1b4f6b', rule: 'よくすべる', big: '冬がきた！', sub: '玉がこおって、つるつる滑る' },
  hole:   { k: '穴', name: '穴',       col: '#57525f', dark: '#1e1b24', ink: '#fff', rule: '出口が特大', big: '穴がきた！', sub: 'ガラポンの穴まで、でかくなった' },
  fuku:   { k: '福', name: '福袋',     col: '#ff8a2a', dark: '#b84a00', ink: '#fff', rule: '', big: '福袋！', sub: '' },
  gold:   { k: '山', name: '一等の山', col: '#ffc81e', dark: '#c07a00', ink: '#6d3a00', rule: '', big: '一等、山！', sub: '' }
};
// 一等を出した日の終わりに、商店街からもらえる差し入れ
const PERKS = {
  oil:   { k: '油', n: '油をさす',           s: 'フタが、早めに開くようになる',         col: '#d99a2b', max: 1 },
  mag:   { k: '磁', n: '強い磁石',           s: 'ほしい玉が、穴に寄ってくる',           col: '#d6202a', max: 2 },
  bun:   { k: '饅', n: 'おわびのまんじゅう', s: '毎日1回、まちがいを許してもらえる',   col: '#b0764a', max: 2 },
  clock: { k: '時', n: '時計をいじる',       s: '閉店までの時計が、1割おそくなる',     col: '#2f7fc4', max: 3 },
  bell:  { k: '鐘', n: 'でかい鐘',           s: '的中でふえる時間が、1秒のびる',       col: '#c08a00', max: 2 },
  fly:   { k: '広', n: 'チラシ配り',         s: '大放出が、的中3回で始まる',           col: '#c0338a', max: 1 },
  fuku:  { k: '福', n: '福袋の在庫',         s: '福の玉が、よくまざるようになる',       col: '#f07818', max: 2 },
  tag:   { k: '値', n: '値札のはりかえ',     s: '的中の点が、3割ふえる',               col: '#1f7a3b', max: 3 }
};

const WISHES = {
  sea:    ['うちの風呂、せまくてね', '貝をひろう場所がなくて', '泳げないけど持っておきたい', '塩を切らしてまして', '船を先に買ったんです'],
  moon:   ['帰り道が暗いんです', '台所の電球が切れまして', 'だんごだけ先に作っちゃった', 'うさぎの実家なんです', '満月でお願いします'],
  fes:    ['静かすぎて眠れんのです', 'はっぴだけ買っちゃった', '月曜を祭りにしたい', '焼きそばの口なんです', 'うちわが、ひまそうで'],
  cat:    ['ひざに乗らない大きさで', '家より大きいと安心です', 'ねずみも大きいんですよ', 'ふとんの代わりにします', '留守番をたのみたくて'],
  tis:    ['鼻が。鼻が。', 'これが本命なんです', 'はずれでいい。はずれがいい', '昨日も、これでした', 'やわらかいので頼みます'],
  wind:   ['洗濯物が乾かなくて', '前髪をぜんぶ上げたい', '凧が弱気なんです', '落ち葉を、となりへ', 'せんぷう機が、へたで'],
  night:  ['いまから昼寝したいので', '星を見る係なんです', 'まぶしいのが苦手で', '夜食を食べたいんです', '朝のつづきが見たくて'],
  spring: ['もう待てません', '花見の席だけ取ったので', '冬に飽きました', 'うすい上着を買ったので', '玄関に1本ほしくて'],
  win:    ['アイスが溶けそうで', '雪だるまの里帰りです', '先にこたつを買ったので', 'なべの用意ができました', '手ぶくろが、よく似合うので'],
  hole:   ['入りたい気分なんです', 'ドーナツを作ろうと思って', '掘るのは、めんどうで', 'ゴルフの練習用です', 'へそくりを、かくします'],
  gold:   ['庭に置くんで', '持って帰ります。歩きで', '登らずに、家で見たい', 'やっほーを言う相手が', '日かげが、ほしくて']
};
// 店の人のひとこと（やおや・とうふ・ふとん・めがね・でんき の順）
const SHOP_TALK = {
  sea:    ['大根が、泳いでいった', '豆腐が、沖へ出ました', 'ふとん、全部しけった', '水中めがね、売れるかも', '店じゅう、ビリビリする'],
  moon:   ['うさぎに、にんじん売れた', '湯豆腐に、月がうつる', 'まぶしくて寝られない', '近すぎて、ピントが合わん', '電球が、売れなくなった'],
  fes:    ['ねぎで太鼓をたたくな', '豆腐は、かつげません', 'ふとん、たたき放題', 'めがねが、ずれ続ける', '音量で負けた'],
  cat:    ['魚屋じゃなくてよかった', '冷ややっこ、なめられた', 'ふとん、全部とられた', 'ねこは、目がいいからなあ', 'こたつを、見つけられた'],
  tis:    ['白菜かと思った', 'それは、豆腐ではない', '軽い。ふとんに負けてない', 'レンズがふける', '静電気で、くっつく'],
  wind:   ['キャベツが、県外へ', '豆腐が、まっぷたつ', 'ふとんが、ほんとに飛んだ', 'めがねだけ残った', '扇風機、全部返品だ'],
  night:  ['なすが、見えない', '黒い豆腐に見える', 'やっと、うちの時代だ', '度のせいじゃないです', '電気、つけましょうか'],
  spring: ['床から、たけのこが', '桜もちと、まちがわれた', '二度寝が、売れていく', '花粉で、何も見えない', '冷房か暖房か、決められん'],
  win:    ['白菜が、甘くなった', '高野豆腐に、なっちゃった', 'ふとんから、出られません', 'レンズが、まっ白だ', 'こたつ、完売です'],
  hole:   ['ごぼうを、抜いたあとかな', '豆腐の角で、ふさげないか', '落ちても、ふとんがある', '度が合っても、底が見えん', 'コンセントではない'],
  gold:   ['山菜が、とれすぎる', 'わき水で、豆腐がうまい', 'まくらにしては、高い', '近すぎて、山に見えない', '電波が、とどかない']
};
// 店をつついたときの返事（やおや・とうふ・ふとん・めがね・でんき の順）
const SHOP_HELLO = [
  ['いらっしゃい。大根だよ', 'トマトは、さわらないで', '福引き券、もうないよ'],
  ['くずれるから、そっとね', '絹と木綿、仲がわるい', 'あぶらあげなら、つつける'],
  ['いま、起きたところです', '枕は、かたさで選びます', '試し寝、3時間までです'],
  ['見えてますよ', '指もんが、つきます', 'それは、上ですか？'],
  ['押すと、つきます', '電池は、別売りです', '直すより、たたきます']
];
// 店長をつついたときのひとこと
const TENCHO = ['山は、ほんとに出ます', '在庫は、見ないで', '鐘は、3代目です', 'わたしも、回したい', 'ちがう玉は、逃がして', '赤字です。たのしい', '月の仕入れ、大変でした', 'ひげは、本物です'];
// 閉店後の「町の案内」に使うことば
const GUIDE = {
  sky: { sea: '高波', moon: '月夜', fes: 'お祭り', cat: 'ねこの毛', tis: '紙ふぶき', wind: '台風', night: 'まっくら', spring: '花ふぶき', win: '大雪', hole: '落とし穴', gold: '落石' },
  woe: { sea: '道が、いつもしめっている', moon: '夜が明るくて、眠れない', fes: '静かな日が、1日もない', cat: 'ひざの数が足りない', tis: '箱の置き場がない', wind: '洗濯物が帰ってこない', night: '朝が来たか、分からない', spring: 'だれも仕事をしない', win: 'ふとんから出られない', hole: '足もとが信用できない', gold: 'どこへ行くにも登り坂' }
};
// 結果画面の「町の年表」。景品がはじめて届いたとき・一等の山（MTS の順）
const CHRON = {
  sea: '海がとどき、店が水につかる', moon: '空に、月がふえる', fes: '祭りがはじまり、終わらない', cat: '巨大ねこが、屋根に住みつく', tis: '町じゅうの鼻が、すっきりする',
  wind: '台風が、引っ越してくる', night: '昼が、なくなる', spring: '桜がさき、だれも働かない', win: '雪がつもり、こたつ完売', hole: '道に、底の見えない穴があく'
};
// 同じ景品が5つ目・10個目に届いたときのひとこと（年表にものる）
const MANY = {
  sea: ['町が、ほぼ港', '魚が、回覧板を回す'], moon: ['夜のほうが明るい', 'うさぎ会が、発足'], fes: ['平日が、なくなる', '太鼓が、時報になる'], cat: ['人より、ねこが大きい', 'ねこに、住民票を出す'], tis: ['鼻かみ放題の町', '箱で、家が建つ'],
  wind: ['傘屋が、店をたたむ', '家が、少し動いた'], night: ['昼ごはんが、夜食に', '朝を、輸入する'], spring: ['全員、花見の席', '桜が、信号をかくす'], win: ['こたつが、つながる', 'ペンギンが、下見に来た'], hole: ['道より、穴が多い', '下にも、町ができる']
};
const CHRON_MT =['裏山が降る。庭には入らない', '岩山が降る。だれも動かせない', '火山が降る。銭湯が、ただになる', 'ゴミ山が降る。分別に3日かかる', 'プリン山が降る。夕食がいらない', '磁石山が降る。自転車が集まる', 'かくれ山が降る。たぶん、ある'];
// 記念写真につく「町内新聞」の見出し（いちばん多い景品でかわる）
const HEADLINES = {
  none:   ['何も起きず。住民、少しがっかり', '福引き、静かに終わる'],
  sea:    ['また海。住民、長ぐつを買い足す', '町の坂、ぜんぶ港になる', '八百屋、昆布を売りはじめる'],
  moon:   ['月がふえ、だんごが足りない', '夜なのに、洗濯物がかわく', 'うさぎ、引っ越し先をまちがえる'],
  fes:    ['祭り、終わる予定なし', '会長「静けさを、福引きの景品に」', '太鼓の音で、豆腐がゆれる'],
  cat:    ['巨大ねこ、町長のいすに座る', 'ねこ、町をひざだと思っている', '魚屋、開店5分で売り切れ'],
  tis:    ['町民の鼻、かつてなく快適', '箱だけで、家が一軒たつ', 'はずれ、いちばん役に立つ'],
  wind:   ['カツラ12個、まだ帰らず', '洗濯物、となりの県で見つかる', '台風、町に住民票を出す'],
  night:  ['朝、3日連続で休み', 'めざまし時計、値くずれ', 'おはようの使い道に困る'],
  spring: ['花見の席、町の面積をこえる', '全員うたたね。会議は中止', 'くしゃみ、町の名物に'],
  win:    ['こたつから出た人、ゼロ', '雪だるま、人口を追いぬく', 'アイス屋、そのまま外に並べる'],
  hole:   ['穴の中にも、穴が見つかる', '落とし物、ぜんぶ同じ場所に', '町長、入ったきり出てこない'],
  gold:   ['山がふえ、平らな道がなくなる', '買い物に、登山ぐつが必要に', '遠足の行き先、玄関になる']
};
// 化学反応が起きた町と、一等の山（MTS の順）が届いた町だけの見出し
const REACT_NEWS = {
  'moon+sea': '大潮で、銭湯が沖へ。営業は続く', 'cat+fes': 'ねこおどり、人の部より人気', 'cat+sea': '泳ぐねこ、水泳部がスカウト', 'cat+moon': 'ねこ、月からおりられず2日目',
  'cat+tis': 'ねこの箱、家賃をとりはじめる', 'fes+sea': 'みこし、となりの国で見つかる', 'fes+night': '花火、だれが上げたか不明', 'moon+night': '月見だんご、月より高く積む',
  'cat+night': '夜道に光る目、全員ねこだった', 'sea+wind': '商店街に波浪注意報。傘は無力', 'tis+wind': '紙ふぶき、まだ何も祝っていない', 'fes+spring': '花見の場所取り、先祖の代から',
  'cat+spring': 'ねこの恋、回覧板で知れわたる', 'spring+wind': '花ふぶき、前が見えず会議が延期', 'sea+spring': '桜色の大魚、だれも食べられず', 'sea+win': 'ペンギン3羽、転入届を出す',
  'cat+win': 'こたつねこ、春まで面会できず', 'fes+win': '雪像に一等の札。店長は無言', 'spring+win': '三寒四温で、衣がえが毎日ある', 'hole+sea': '海の栓、拾った方は店長まで',
  'cat+hole': 'ねこ、穴を3時間見て帰る', 'hole+moon': '月、地下から出勤。遅刻が多い'
};
const MT_NEWS = ['裏山、庭に入らず玄関をふさぐ', '岩山、動かないので番地がつく', '火山、焼きいも屋が並んで営業', 'ゴミ山、燃える日を8回に分ける', 'プリン山、ふもとから減っている', '磁石山、小銭と自転車を返さず', 'かくれ山、地図に「たぶん」と記載'];
const THANKS = ['そう、これこれ！', '袋はいりません', '家、入るかな', '一生だいじにします', '抱えて帰ります'];
const THANKS_BY = { // 景品ごとのお礼
  sea:    ['冷蔵庫に入るかな', 'くさりやすいですか？', '波の音、止められます？'],
  moon:   ['画びょうで、とめます', '思ったより、あったかい', '満ち欠けは、自動ですか'],
  fes:    ['今夜から、毎晩やります', '近所に、先にあやまります', 'わっしょい。わっしょい'],
  cat:    ['なでるのに3日かかる', '名前は「ちび」にします', 'えさ代は、考えません'],
  tis:    ['ついに、本命が', '一等より、うれしい', 'ふう。たすかった'],
  wind:   ['かばんに入れて帰ります', 'もう、髪がすごい', '目の所だけ、ください'],
  night:  ['おやすみなさい', '朝は、いりません', '冷やして使います'],
  spring: ['くしゃみが出た。本物だ', '部屋着で来てよかった', '押し入れに入れます'],
  win:    ['手で持つと、へりますね', '夏まで、とっておきます', '寒い。うれしい。寒い'],
  hole:   ['何も入っていない。完璧だ', '軽い。とても軽い', '落とさないように…落ちる'],
  gold:   ['せおって帰ります', '玄関、通るかな', '表札を、山に変えます']
};
const WRONGS = ['…まあ、もらっときます', 'ちがうけど、大きいからいいか', '頼んでないのに、でかい', '家族になんて言おう', '返品は、できますか', '玉と目が合ったので、もらいます'];

const WRONG_BY = { // まちがえて届いた景品ごとの反応
  sea:    ['くつ下まで、ぬれました', '海は、先週もらいました', '泳いで帰るんですか'],
  moon:   ['うちの天井、そんなに高くない', '明るい。けど、ちがう', 'うさぎ付きは、困ります'],
  fes:    ['いま、静かな気分でして', 'はっぴを着せないで', '太鼓が、注文より大きい'],
  cat:    ['もう、ひざに乗られてます', 'かわいい。ちがうけど、かわいい', 'ねこに、選ばれてしまった'],
  tis:    ['これで、なみだをふきます', 'ちょうど、泣くところでした', '…ちーん'],
  wind:   ['整えた髪が、むだに', 'かさが、裏がえりました', '注文書が、飛んでった'],
  night:  ['目の前が、まっくらです', 'まだ、昼ごはん前です', 'どこにいますか、みなさん'],
  spring: ['くしゃみで、返事します', '浮かれて、忘れそうです', '頭に、花がさきました'],
  win:    ['心も、冷えました', '半そでで来たんです', '鼻水が、つららに'],
  hole:   ['受け取ったら、落ちました', '期待に、穴があきました', '何ももらえてない気がする']
};

// 玉が穴に近づいたときの、お客さんの声（ほしい玉・ちがう玉）
const HOPES = [
  ['そこ！ そこ！', 'きた、きた！', 'もうちょい！', 'いける、いける！', '目が合いました！'],
  ['それじゃない！', 'まって、まって！', 'ちがう、ちがう！', '回して！ 逃がして！', 'その子は、だめ！']
];
// お客さんの種類ごとのひとこと（customer の kind の順）
const KIND_LINES = [
  ['補助券を、40年ためました', '孫より、わたしがほしい'],
  ['会議は、ぬけてきました', '経費で落ちますか'],
  ['おこづかい、ぜんぶ使う', '宿題より、だいじなんです'],
  ['ほしい。わん。', 'うめる場所は、決めてあります'],
  ['ホシイ、トイウ気持チ、2日目', '充電中ニ、夢デ見マシタ'],
  ['今日だけ、歩いてきました', '町じゅうが、いま停電です'],
  ['とける前に、お願いします', '暖房、切ってもらえます？'],
  ['地球みやげに、ひとつ', '円盤、二重駐車なんです'],
  ['抱きしめたい。でも刺さる', '水は、先月のんだので平気'],
  ['生きてるうちに、ほしかった', '手が、すりぬけるんですけど'],
  ['じめじめしながら待ってました', '食べられる方の、きのこです'],
  ['いま、すすぎの途中です', 'くつ下を片方、お返しします']
];
// 「だれが、何をほしがるか」の組み合わせごとのひとこと（kind の順）。海と月は、練習で出るので全員分ある
const KIND_WISH = [
  { sea: '若いころ、もぐってました', moon: '針に糸を通す、明かりに', fes: 'ばあさん会で、おどります', cat: '先代より、大きい子をね', tis: '飴をつつむのに、いるの', win: 'ぬか床が、よろこぶのよ', night: '朝4時に、目がさめるので', spring: 'あと100回は、見たいわ', gold: 'ひざのリハビリに、ひとつ' },
  { sea: '出張先を、海にしたい', moon: '残業の友に、したくて', fes: '部長より、目立ちたい', cat: '会議に、同席させます', tis: '始末書で、泣いたので', wind: '電車を、止めてほしい', night: 'もう定時だと、言いはりたい', hole: '入りたい。いますぐ', spring: '有休と、いっしょに使います', gold: '部長に、登らせます' },
  { sea: 'うきわ、ふくらませてきた', moon: 'ボールに、ちょうどいい', fes: 'あしたも、わたあめがいい', cat: 'ぜったい、ちゃんと世話する', tis: '鼻血が、出そうなので', wind: '学校、休みになるかな', night: '夜ふかし、してみたい', win: '雪がっせん、ひとりで勝つ', hole: '0点のテストを、うめる', gold: '自由研究に、出します' },
  { sea: '犬かきを、見せたい。わん。', moon: 'ほえる相手がほしい。わん。', fes: 'しっぽが、もうおどってる', cat: '…友だちに、なりたい。わん。', wind: '耳が、旗みたいになる。わん。', night: '番犬は、夜が本番。わん。', win: '庭を、かけ回る。わん。', hole: '先に、掘られていた。わん。', gold: '散歩コースにする。わん。' },
  { sea: 'サビテモ、イイ。見タイ', moon: '電池ニ、見エマス', fes: 'オドル機能、未使用デス', cat: 'ナデル機能ヲ、試シタイ', tis: '涙ガ出ルヨウ、改造シタ', night: '充電ニ、向イテイマス', win: '熱クナッタノデ、冷ヤシタイ', hole: 'ネジガ、落チテイマセンカ', gold: '登ル理由ヲ、計算中' },
  { sea: '電気うなぎに、会いたくて', moon: '街灯の、ライバルなので', fes: 'ちょうちん、下げ放題です', cat: '背くらべの、相手がほしい', wind: 'そろそろ、座りたくて', night: '街灯の出番を、ふやしたい', spring: 'となりの電柱に、告白します', win: '電線に、つららがほしい', hole: '立つのに、ちょうどいい', gold: '鉄塔に、なりたいんです' },
  { sea: 'とけたら、海になるので', moon: '丸いので、親せきかと', fes: '熱気で、少しやせたい', cat: '冷たくても、乗ってくれる？', tis: 'とけた床を、ふくので', wind: '頭が飛んだら、拾ってね', night: '涼しいうちに、帰ります', spring: '一度だけ、会ってみたい', win: 'ふるさとの味なんです', gold: '万年雪に、なりたい' },
  { sea: '青いのを、星にはります', moon: '駐車場に、使います', fes: '円盤も、輪になって回ります', cat: '地球の王だと、聞きました', tis: 'お金にします。白いので', wind: '円盤が、酔う練習をします', night: 'いつもの景色が、ほしくて', hole: 'うちの星の、裏口なんです', gold: '地球の、とがってる所を' },
  { sea: '一度くらい、おぼれたい', moon: '砂漠で、よく見ました', fes: '風船の係だけは、できません', cat: 'つめとぎに、どうぞ', tis: '刺して、配ります', wind: '砂は、ついてきますか', night: '砂漠の夜は、寒くてね', spring: '花なら、もう咲いてます', win: '上着が、着られないのに', gold: '砂じゃない山が、見たい' },
  { sea: '足がないので、ぬれません', moon: '出るなら、満月の日に', fes: 'お盆だけじゃ、足りない', cat: 'ひざを、すりぬけるけど', tis: '体の布を、つぎ足したくて', wind: '飛ばされて、天井にはまる', night: '出勤時間を、のばしたい', spring: '生きてる感じが、したくて', win: '寒気は、わたしのせいです', hole: '帰り道なんです', gold: '化けて出るなら、山です' },
  { sea: 'だしが出る、自信があります', moon: '月見きのこに、なりたい', fes: '焼かれない屋台を、ひとつ', cat: 'かさの下が、空いてます', tis: 'かさを、ふいてください', night: '暗くて、しめった所が好き', spring: '秋しか、呼ばれないので', win: 'なべの季節が、こわい', hole: 'じめっとした、いい物件', gold: '実家なんです' },
  { sea: 'すすぎに、使います', moon: 'うさぎも、洗います', fes: 'はっぴ、40枚たまってます', cat: '回ってると、入ってくるので', tis: 'ポケットに、入ってたやつ', wind: '脱水を、手伝ってほしい', night: '夜中に、回したい', spring: '花びらは、色移りします', win: 'こおった靴下が、立つんです', hole: '靴下の片方、ここですか', gold: '洗濯物の山なら、あるんです' }
];
// お客さんの種類ごとのお礼
const KIND_THANKS = [
  ['長生きは、するものね', '仏だんに、入るかしら'], ['領収書、もらえますか', '名刺、置いていきます'], ['先生に、じまんする！', 'お母さんに、しかられる'], ['わん。わんわん。わん。', 'くわえて、帰ります'],
  ['喜ビ、98%。測定中', 'オ礼ニ、光リマス'], ['しびれるほど、うれしい', '電線に、かけて帰ります'], ['うれしくて、とけそう', '胸があつい。まずい'], ['星に、じまんします', '円盤、もう満員です'],
  ['だきしめて、いいですか', 'トゲが、少しぬけました'], ['成仏しそうに、うれしい', '持てた！ 初めて持てた'], ['うれしくて、生えました', 'かさが、ひらきました'], ['回って、よろこびます', '洗っても、いいですか']
];
// くせの強いお客さん
const MODES = {
  two:  { tag: '2個ほしい人', lines: ['右手と左手で持ちます', '片方は、ひやかし用です', '1個だと、さみしがるので'] },
  not:  { tag: 'あまのじゃく', lines: ['それだけは、いやなんです', '先週それで、こりました', '家にもう4つあるんです'] },
  or:   { tag: 'どっちか', lines: ['決めきれず、夜が明けました', 'どっちでも泣いて喜びます', '妻と意見が割れまして'] },
  rush: { tag: '急ぎ・点2倍', lines: ['バスが来ちゃう！', 'なべに火をかけたまま！', 'もう半分、走ってます！'] },
  seq:  { tag: '順番どおり', lines: ['順番だけは、ゆずれません', '逆だと、えらいことになります', '2個目は、点が3倍です'] }
};
// 一等の山は日がわり
const MTS = [
  { n: '裏山',   s: 'つついて気絶させ、そのスキに出せ', col: '#5d8f5a', cap: '#ffffff', hard: 1, say: ['いやじゃ', 'まだ早い', '登らせん'] },
  { n: '岩山',   s: 'かたい。2回つつくと気絶する', col: '#8a8178', cap: '#d9d4cc', hard: 2, say: ['動かん', 'びくともせん', 'かたいぞ'] },
  { n: '火山',   s: 'ときどき噴火して、まわりを吹きとばす', col: '#7a4436', cap: '#ff7a2e', hard: 1, say: ['熱いぞ', 'さわるな', 'ふん！'] },
  { n: 'ゴミ山', s: '逃げるたびに、ゴミ玉をふやす', col: '#7d8a63', cap: '#c9d17a', hard: 1, say: ['捨てないで', '分別して', 'まだ使える'] },
  { n: 'プリン山', s: 'ずっとぷるぷる。気絶からも、すぐ起きる', col: '#ffdf85', cap: '#8a4716', hard: 1, say: ['ぷるん', 'くずれる', 'スプーン禁止'] },
  { n: '磁石山', s: 'まわりの玉を吸いよせる。気絶中は、はがれる', col: '#8d97a3', cap: '#d6202a', hard: 1, say: ['くっつくぞ', 'N極じゃ', 'はなれん'] },
  { n: 'かくれ山', s: 'ときどき消える。気絶すると見える', col: '#8f86c4', cap: '#e6e1ff', hard: 1, say: ['いないよ', '気のせいだ', '見るな'] }
];
// 勲章（端末に保存。条件は game.js）
const MEDALS = {
  hit:   ['はじめの一歩', 'お客さんのほしい玉を出す'],
  gold:  ['山、出ました', '一等の山を出す'],
  combo: ['5連続的中', '1回もまちがえずに、5つ出す'],
  quick: ['せっかち', 'フタが開いてすぐ、5回当てる'],
  fever: ['在庫一掃', '大放出で、25個出す'],
  react: ['まぜるな危険', '1回の営業で、化学反応を5種'],
  task:  ['町内会の星', '1回の営業で、お願いを2つ達成'],
  cat:   ['ねこの町', '巨大ねこを5匹とどける'],
  sea:   ['水没', '海を5つとどける'],
  miss:  ['それじゃない', '1回の営業で、5回まちがえる'],
  big:   ['建国', '景品を60個とどける'],
  day4:  ['三角の向こう', '5日目まで営業する'],
  day7:  ['山のぬし', '7日目まで営業する'],
  pt:    ['1万点の町', '10000点をとる']
};
// 景品どうしの化学反応（キーは名前順）
const REACTS = {
  'moon+sea':    { n: '大潮', s: '月が海をひっぱって、風呂おけが流れた' },
  'cat+fes':     { n: 'ねこおどり', s: '屋根の上で、もう止まらない' },
  'cat+sea':     { n: 'ねこ、海へ', s: '泳げた。本人がいちばん驚いている' },
  'cat+moon':    { n: 'ねこ、月へ', s: 'のぼったが、おりられない' },
  'cat+tis':     { n: 'ねこ、箱へ', s: '入れる大きさではないのに、入った' },
  'fes+sea':     { n: 'みこし出航', s: 'かつぐ人を置いて、行ってしまった' },
  'fes+night':   { n: '花火', s: '夜が届いたので、上げました' },
  'moon+night':  { n: 'お月見', s: 'だんごの山が届いた。一等ではない' },
  'cat+night':   { n: '目だけねこ', s: '暗くて、目しか見えない' },
  'sea+wind':    { n: '大しけ', s: '商店街に、波浪注意報' },
  'tis+wind':    { n: '紙ふぶき', s: '拾う人は、決まっていない' },
  'fes+spring':  { n: '花見', s: '場所取りだけで、3日目に入った' },
  'cat+spring':  { n: 'ねこの恋', s: '屋根の上で、ずっと見つめ合っている' },
  'spring+wind': { n: '花ふぶき', s: '前が見えない。きれいだからいい' },
  'sea+spring':  { n: '桜色の大魚', s: 'つられて、魚まで春になった' },
  'sea+win':     { n: '流氷', s: '知らないペンギンが、3羽乗ってきた' },
  'cat+win':     { n: 'こたつねこ', s: '出てこない。たぶん春まで' },
  'fes+win':     { n: '雪まつり', s: '雪像が、一等より山らしい' },
  'spring+win':  { n: '三寒四温', s: '冬も春も帰らない。服に困る' },
  'hole+sea':    { n: '栓が抜けた', s: '海の底に、栓があったらしい' },
  'cat+hole':    { n: 'ねこ、のぞく', s: '3時間ずっと、穴を見ている' },
  'hole+moon':   { n: '地下の月', s: '穴から月がのぼる。地下は満員' }
};
const reactKey = (a, b) => [a, b].sort().join('+');

const Art = (() => {
  'use strict';
  const FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI","Noto Sans JP",sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const PI = Math.PI;

  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, PI * 2); }
  // 文字。maxW を超えるときは自動で小さくする
  function text(c, s, x, y, size, col, o) {
    o = o || {};
    c.save();
    c.font = '900 ' + size + 'px ' + FONT;
    if (o.maxW) {
      const w = c.measureText(s).width;
      if (w > o.maxW) c.font = '900 ' + (size * o.maxW / w) + 'px ' + FONT;
    }
    c.textAlign = o.align || 'center';
    c.textBaseline = 'middle';
    if (o.stroke) {
      c.lineJoin = 'round';
      c.lineWidth = o.sw || 5;
      c.strokeStyle = o.stroke;
      c.strokeText(s, x, y);
    }
    c.fillStyle = col;
    c.fillText(s, x, y);
    c.restore();
  }

  function textW(c, s, size) { c.save(); c.font = '900 ' + size + 'px ' + FONT; const w = c.measureText(s).width; c.restore(); return w; }

  function eyes(c, x, y, gap, r, lx, ly) {
    for (const s of [-1, 1]) {
      c.fillStyle = '#fff'; circle(c, x + s * gap, y, r); c.fill();
      c.fillStyle = '#231815'; circle(c, x + s * gap + (lx || 0) * r * 0.4, y + (ly || 0) * r * 0.4, r * 0.58); c.fill();
    }
  }

  function blink(c, x, y, gap, r) { // まばたき
    c.strokeStyle = '#231815'; c.lineWidth = Math.max(1.4, r * 0.55);
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * gap, y - r * 0.4, r, 0.35, PI - 0.35); c.stroke(); }
  }

  function noshi(c, x, y, s) { // 景品の札
    c.save();
    c.translate(x, y); c.rotate(-0.12);
    c.fillStyle = '#fff'; rr(c, -15, -9, 30, 18, 2); c.fill();
    c.strokeStyle = '#d6202a'; c.lineWidth = 2; c.stroke();
    text(c, s, 0, 1, 11, '#d6202a');
    c.restore();
  }

  // ---------- 商店街 ----------
  // 3つめは店の高さ。短い画面でも、看板が注文の吹き出しの上に出る高さにしてある
  const SIGNS = [['やおや', '#4f9d4a', 57], ['とうふ', '#5c86b8', 55], ['ふとん', '#c9638f', 60], ['めがね', '#7b62b5', 55], ['でんき', '#d08a2e', 58]];

  function fallY(it, now) {
    const d = clamp((now - it.born) / (it.type === 'gold' ? 1.1 : 0.5), 0, 1);
    return -(1 - d * d) * fallH;
  }
  function squish(c, it, now, x, b) { // 着地した瞬間、むにっとつぶれてはずむ。呼ぶ側で save / restore する
    const t = now - it.born - (it.type === 'gold' ? 1.1 : 0.5);
    if (!(t > 0 && t < 0.6)) return;
    const q = Math.sin(t * 16) * (1 - t / 0.6) * (it.type === 'gold' ? 0.13 : 0.24);
    c.translate(x, b); c.scale(1 + q * 0.7, 1 - q); c.translate(-x, -b);
  }
  // はじめて届いた景品（show）は、空のまんなかに大きく降ってから、いつもの場所へ小さくなって収まる。呼ぶ側で save / restore する
  // (x, b):いつもの場所の足もと (X, B):大きく見せる場所の足もと S:大きさ。もどり値は、大きく見せている度合い（1→0）
  const grandK = (it, now) => { const q = it.show ? clamp((now - it.born - 1.25) / 0.5, 0, 1) : 1; return 1 - q * q * (3 - 2 * q); };
  function grand(c, it, now, x, b, X, B, S) {
    const k = grandK(it, now);
    if (k <= 0) return 0;
    const s = 1 + (S - 1) * k;
    c.translate(x + (X - x) * k, b + (B - b) * k); c.scale(s, s); c.translate(-x, -b);
    return k;
  }
  function bigLantern(c, x, y, r, now) { // 祭りがはじめて届いたときの、大ちょうちん
    c.save(); c.translate(x, y); c.rotate(Math.sin(now * 7) * 0.07);
    c.strokeStyle = '#513'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -r * 1.1); c.lineTo(0, -r * 1.5); c.stroke();
    c.fillStyle = 'rgba(255,200,90,.35)'; circle(c, 0, 0, r * 1.25); c.fill();
    c.fillStyle = '#3a0c10'; rr(c, -r * 0.5, -r * 1.14, r, r * 2.28, r * 0.1); c.fill();
    c.fillStyle = '#ec4534'; c.beginPath(); c.ellipse(0, 0, r * 0.94, r, 0, 0, PI * 2); c.fill();
    c.strokeStyle = 'rgba(90,18,22,.28)'; c.lineWidth = Math.max(1, r * 0.03);
    for (const o of [-0.7, -0.4, 0.4, 0.7]) { const w = r * 0.94 * Math.sqrt(1 - o * o); c.beginPath(); c.moveTo(-w, o * r); c.quadraticCurveTo(0, o * r * 1.15, w, o * r); c.stroke(); }
    eyes(c, 0, -r * 0.55, r * 0.26, r * 0.15, Math.sin(now * 3), 0.3);
    text(c, '祭', 0, r * 0.17, r * 0.95, '#fff');
    c.restore();
  }
  // 海がはじめて届いたときの大波。店のうしろに立ち上がり、1.25秒すぎに町へくずれる。t:届いてからの秒 H:いちばん高いときの高さ
  function bigWave(c, t, now, W, g, H) {
    if (t <= 0 || t >= 1.75) return;
    const up = 1 - Math.pow(1 - clamp(t / 0.6, 0, 1), 3), dn = Math.pow(clamp((t - 1.25) / 0.45, 0, 1), 2), h = H * up * (1 - dn);
    if (h < 6) return;
    const X = x => W * (x - 0.3 * dn) + Math.sin(now * 3) * 3, Y = y => g - h * y;
    const P = [[X(1.5), Y(0.55)], [X(0.95), Y(1.06)], [X(0.6), Y(1.1)], [X(0.3), Y(0.66)]]; // 波の背中の線
    const at = (s, i) => { const u = 1 - s; return u * u * u * P[0][i] + 3 * u * u * s * P[1][i] + 3 * u * s * s * P[2][i] + s * s * s * P[3][i]; };
    const gr = c.createLinearGradient(0, g - h, 0, g);
    gr.addColorStop(0, '#6fc3f2'); gr.addColorStop(0.35, '#2f86e8'); gr.addColorStop(1, '#1b5cae');
    c.fillStyle = gr; c.beginPath(); c.moveTo(P[0][0], g); c.lineTo(P[0][0], P[0][1]);
    c.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]);
    c.bezierCurveTo(X(0.42), Y(0.84), X(0.6), Y(0.7), X(0.5), Y(0.36));
    c.quadraticCurveTo(X(0.38), Y(0.08), X(-0.4), g); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 5; c.lineCap = 'round'; // 波のすじ
    for (let i = 0; i < 4; i++) { const sx = 0.6 + i * 0.12; c.beginPath(); c.moveTo(X(sx + 0.03), Y(0.06)); c.quadraticCurveTo(X(sx - 0.03), Y(0.2), X(sx + 0.02), Y(0.4 - (i % 2) * 0.08)); c.stroke(); }
    c.lineCap = 'butt';
    for (const o of [['#bfe3fa', 1.22, 0.018], ['#fff', 0.98, 0]]) { // 波がしらの泡。水色のかげの上に、大小の白い泡をびっしり重ねて、1本の厚い波がしらに見せる。まんなかが厚く、先へ向かって細くなる
      c.fillStyle = o[0];
      for (let i = 0; i <= 34; i++) { const s = 0.28 + i * 0.72 / 34, z = H * (0.013 + 0.029 * Math.sin(Math.pow(i / 34, 0.9) * 2.75)) * (0.8 + ((i * 7) % 5) * 0.14) * o[1]; circle(c, at(s, 0) + Math.sin(now * 9 + i * 2) * 2, at(s, 1) + H * o[2] + ((i * 3) % 4 - 1.5) * H * 0.006 + Math.cos(now * 8 + i) * 2, z); c.fill(); }
    }
    for (let i = 0; i < 9; i++) { // 波の先から、ちぎれて落ちる水玉
      const q = (now * 1.1 + i / 9) % 1; circle(c, P[3][0] - H * 0.02 + Math.sin(i * 2.6) * H * 0.07 - q * H * 0.05, P[3][1] + q * q * H * 0.34, H * 0.014 * (1.2 - q)); c.fill();
    }
    const fx = X(0.74), fy = Y(0.64), r = H * 0.038; // 波にも顔がある
    eyes(c, fx, fy, r * 1.7, r, -0.9, 0.5);
    c.fillStyle = '#123f7a'; c.beginPath(); c.arc(fx - r * 0.3, fy + r * 1.5, r * 0.95, 0, PI); c.closePath(); c.fill();
  }
  let fallH = 330; //落ちてくる高さ。記念写真では空が高いので、そのぶん上から
  const scaleOf = ground => clamp((ground - 44) / 190, 0.9, 1.75);
  const roofY = (ground, i) => ground - SIGNS[i][2] * scaleOf(ground) - 12;
  const HOLE_X = 0.42; // 1つめの穴の場所
  const MOON_Y = 120; // 月の高さ。低い画面（月の半径 約26）でも、差し入れの印（下のはし94）にかからない

  function miniCat(c, x, y, s, col, arm) { // y は足もと。arm で手を上げる
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6, -15); c.lineTo(-14, -15 - arm * 11); c.moveTo(6, -15); c.lineTo(14, -15 + arm * 11); c.stroke();
    c.beginPath(); c.moveTo(6, -4); c.quadraticCurveTo(17, -2, 16, -13); c.lineWidth = 3.5; c.stroke(); c.lineCap = 'butt';
    c.fillStyle = col; rr(c, -8, -21, 16, 21, 7); c.fill();
    c.beginPath(); c.moveTo(-10, -28); c.lineTo(-9, -41); c.lineTo(0, -34); c.lineTo(9, -41); c.lineTo(10, -28); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, -27, 11, 9, 0, 0, PI * 2); c.fill();
    eyes(c, 0, -28, 4.4, 2.7, 0, 0.3);
    c.fillStyle = '#ffb0b0'; circle(c, 0, -24, 1.4); c.fill();
    c.restore();
  }
  function dango(c, x, y, r) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) {
      c.fillStyle = '#fffdf2'; c.strokeStyle = '#d8c9a4'; c.lineWidth = 1.5;
      circle(c, x + (i - (2 - j) / 2) * r * 1.9, y - r - j * r * 1.6, r); c.fill(); c.stroke();
    }
  }
  // 化学反応でふえる町の絵。e: now, top, g(地面), W, ts, sea(海面), a(登場0〜1), roof(i)
  const REACT_ART = {
    'moon+sea'(c, e) {
      const x = (e.t * 16 + e.W * 0.62 + 60) % (e.W + 120) - 60, y = e.sea + Math.sin(e.now * 2) * 5; // お客さんと重ならない、右よりから流れだす
      c.save(); c.translate(x, y); c.rotate(Math.sin(e.now * 1.6) * 0.12); c.scale(e.a, e.a);
      c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { circle(c, -12 + i * 13, -40 - (e.now * 14 + i * 9) % 22, 5 - i); c.fill(); }
      c.fillStyle = '#ffdcb8'; circle(c, 0, -26, 11); c.fill(); c.fillStyle = '#fff'; c.fillRect(-9, -40, 18, 6);
      eyes(c, 0, -26, 4.5, 2.6, 0.5, 0.5);
      c.fillStyle = '#c98a4b'; rr(c, -30, -19, 60, 24, 6); c.fill(); c.fillStyle = '#8a5a2c'; c.fillRect(-30, -10, 60, 4);
      c.restore();
    },
    'cat+fes'(c, e) {
      for (let i = 0; i < 5; i++) {
        const b = Math.sin(e.now * 7 + i * 0.5), x = e.W * (i + 0.5) / 5 + b * 7;
        miniCat(c, x, e.roof(i) - Math.abs(b) * 7, 0.95 * e.a, ['#9a6240', '#4b4b55', '#fff', '#d98a45', '#c9b8a2'][i], b);
        c.fillStyle = '#d6202a'; c.fillRect(x - 10 * e.a, e.roof(i) - Math.abs(b) * 7 - 34 * e.a, 20 * e.a, 3);
      }
    },
    'cat+sea'(c, e) {
      const x = e.W + 50 - (e.t * 24 + e.W * 0.3 + 50) % (e.W + 100), y = e.sea + Math.sin(e.now * 3) * 4;
      c.save(); c.translate(x, y); c.scale(-1.15 * e.a, 1.15 * e.a);
      miniCat(c, 0, 8, 1, '#d98a45', Math.sin(e.now * 9));
      c.strokeStyle = '#ff5f7c'; c.lineWidth = 7; c.beginPath(); c.ellipse(0, -5, 17, 6, 0, 0, PI * 2); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 7; c.setLineDash([7, 9]); c.beginPath(); c.ellipse(0, -5, 17, 6, 0, 0, PI * 2); c.stroke(); c.setLineDash([]);
      c.restore();
    },
    'cat+moon'(c, e) {
      const x = e.W - 66, y = e.top + MOON_Y - 19 * Math.sqrt(e.ts);
      miniCat(c, x, y, 0.95 * e.a, '#4b4b55', Math.sin(e.now * 2) * 0.3);
      if (Math.sin(e.now * 0.8) > 0) text(c, 'おろして', x - 48, y - 20, 12, '#fff', { stroke: '#3a2a55', sw: 4 });
    },
    'cat+tis'(c, e) {
      const x = e.W * 0.3, y = e.roof(1), s = e.a * 1.25;
      miniCat(c, x, y - 12 * s, s, '#e8dccb', 0);
      c.fillStyle = '#7cc7d8'; rr(c, x - 24 * s, y - 20 * s, 48 * s, 21 * s, 3); c.fill();
      c.fillStyle = '#fff'; rr(c, x - 24 * s, y - 20 * s, 48 * s, 5 * s, 2); c.fill();
      text(c, '満室', x, y - 7 * s, 10 * s + 0.1, '#fff');
    },
    'fes+sea'(c, e) {
      const x = (e.t * 30 + e.W * 0.55 + 70) % (e.W + 140) - 70, y = e.sea + 4 + Math.sin(e.now * 2.4) * 5;
      c.save(); c.translate(x, y); c.rotate(Math.sin(e.now * 2) * 0.1); c.scale(e.a, e.a);
      c.fillStyle = '#8a5a2c'; c.fillRect(-38, -8, 76, 6);
      c.fillStyle = '#d6202a'; c.fillRect(-17, -32, 34, 25); c.fillStyle = '#ffcf3d'; c.fillRect(-17, -20, 34, 4);
      c.fillStyle = '#3a2a22'; c.beginPath(); c.moveTo(-30, -30); c.quadraticCurveTo(-10, -36, 0, -50); c.quadraticCurveTo(10, -36, 30, -30); c.closePath(); c.fill();
      c.fillStyle = '#ffcf3d'; circle(c, 0, -52, 5); c.fill();
      c.restore();
    },
    'fes+night'(c, e) {
      for (let i = 0; i < 3; i++) {
        const t = (e.now * 0.55 + i * 0.37) % 1, n = Math.floor(e.now * 0.55 + i * 0.37), x = e.W * (0.15 + 0.7 * ((n * 0.37 + i * 0.31) % 1)), y = e.top + 75 + (n * 29 + i * 31) % 70;
        const col = ['#ffe14a', '#ff7aa8', '#7be0ff', '#9dff9d'][(n + i) % 4];
        if (t < 0.25) { c.fillStyle = col; circle(c, x, e.g - 60 - (e.g - 60 - y) * (t / 0.25), 3); c.fill(); continue; }
        const q = (t - 0.25) / 0.75, r = 52 * (1 - Math.pow(1 - q, 3)) * e.a;
        c.globalAlpha = 1 - q; c.fillStyle = col;
        for (let k = 0; k < 22; k++) { const a = k * PI / 11, rr2 = k % 2 ? r : r * 0.62; circle(c, x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 + q * q * 14, 2.8); c.fill(); }
        c.globalAlpha = 1;
      }
    },
    'moon+night'(c, e) {
      const x = e.W * 0.5, y = e.roof(2);
      c.fillStyle = '#c98a4b'; c.fillRect(x - 25 * e.a, y - 8, 50 * e.a, 8);
      dango(c, x, y - 8, 7.5 * e.a);
      c.strokeStyle = '#d9c27a'; c.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + 31, y); c.quadraticCurveTo(x + 33, y - 26, x + 38 + i * 6 + Math.sin(e.now * 2 + i) * 3, y - 40 * e.a + i * 5); c.stroke(); }
    },
    'cat+night'(c, e) {
      for (let i = 0; i < 6; i++) {
        if (Math.sin(e.now * 1.3 + i * 2.1) < -0.8) continue;
        const x = (i * 71 + 30) % e.W, y = e.top + 66 + (i * 47) % 90;
        c.fillStyle = '#d9ff5a';
        for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 9, y, 6 * e.a, 7 * e.a, 0, 0, PI * 2); c.fill(); }
        c.fillStyle = '#1b1430'; c.fillRect(x - 10, y - 5, 2.4, 10); c.fillRect(x + 8, y - 5, 2.4, 10);
      }
    },
    'sea+wind'(c, e) {
      c.strokeStyle = 'rgba(225,245,255,.75)'; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < 34; i++) { const q = (i * 0.137 + e.now * 1.5) % 1, x = (i * 61 + e.W - q * 90) % (e.W + 30), y = e.top + 40 + q * (e.g - e.top - 40); c.moveTo(x, y); c.lineTo(x - 6, y + 15); }
      c.stroke();
      c.fillStyle = '#fff'; // 波がしら
      for (let i = 0; i < 5; i++) { const x = ((i * 97 - e.now * 60) % (e.W + 60) + e.W + 60) % (e.W + 60) - 30, h = 15 * e.a; c.beginPath(); c.moveTo(x - 24, e.sea + 4); c.quadraticCurveTo(x - 5, e.sea - h * 1.7, x + 15, e.sea - h * 0.4); c.quadraticCurveTo(x + 2, e.sea - h * 0.5, x + 10, e.sea + 4); c.fill(); }
    },
    'tis+wind'(c, e) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) {
        const x = (i * 83 + e.now * (70 + i % 4 * 22)) % (e.W + 30) - 15, y = e.top + 50 + (i * 47 + Math.sin(e.now * 2 + i) * 24 + 300) % Math.max(60, e.g - e.top - 120);
        c.save(); c.translate(x, y); c.rotate(e.now * 3 + i); c.scale(1, Math.cos(e.now * 4 + i)); c.fillRect(-6, -5, 12, 10); c.restore();
      }
    },
    'fes+spring'(c, e) {
      const x = e.W * 0.72, y = e.roof(3);
      c.fillStyle = '#2f86e8'; c.beginPath(); c.moveTo(x - 42 * e.a, y + 3); c.lineTo(x - 30 * e.a, y - 7); c.lineTo(x + 42 * e.a, y - 7); c.lineTo(x + 34 * e.a, y + 3); c.fill();
      for (let i = 0; i < 2; i++) {
        const px = x - 18 + i * 34, b = Math.sin(e.now * 5 + i * 2) * 2;
        c.fillStyle = ['#f2a63c', '#8e6bb0'][i]; rr(c, px - 10, y - 24 + b, 20, 20, 8); c.fill();
        c.fillStyle = '#ffdcb8'; circle(c, px, y - 32 + b, 11); c.fill(); eyes(c, px, y - 33 + b, 4, 2.5, i ? -1 : 1, 0);
        c.fillStyle = '#d6202a'; c.fillRect(px - 10, y - 42 + b, 20, 4);
      }
      if (Math.sin(e.now * 1.2) > 0) text(c, 'かんぱい', x, y - 54, 13, '#d6202a', { stroke: '#fff', sw: 4 });
    },
    'cat+spring'(c, e) {
      const x = e.W * 0.9, y = e.roof(4);
      miniCat(c, x - 17, y, 0.9 * e.a, '#4b4b55', 0.2); miniCat(c, x + 13, y, 0.9 * e.a, '#fff', -0.2);
      text(c, '♥', x - 2, y - 46 + Math.sin(e.now * 4) * 4, 24 * e.a + 0.1, '#ff4f8f', { stroke: '#fff', sw: 4 });
    },
    'spring+wind'(c, e) {
      for (let i = 0; i < 46; i++) {
        const x = (i * 59 + e.now * (95 + i % 5 * 25)) % (e.W + 30) - 15, y = e.top + 44 + (i * 37 + Math.sin(e.now * 1.6 + i) * 16 + 200) % Math.max(60, e.g - e.top - 50);
        c.fillStyle = i % 3 ? '#ff9fca' : '#ffd3e6'; c.beginPath(); c.ellipse(x, y, 5.5, 3, e.now * 3 + i, 0, PI * 2); c.fill();
      }
    },
    'sea+spring'(c, e) {
      const t = (e.now * 0.28) % 1, x = e.W * (0.15 + 0.7 * t), y = e.sea + 30 - Math.sin(t * PI) * 105;
      if (t > 0.97) return;
      c.save(); c.translate(x, y); c.rotate(-0.9 + t * 1.8); c.scale(e.a * 1.3, e.a * 1.3);
      c.fillStyle = '#ff86ad'; c.beginPath(); c.ellipse(0, 0, 28, 15, 0, 0, PI * 2); c.fill();
      c.beginPath(); c.moveTo(-22, 0); c.lineTo(-42, -13); c.lineTo(-37, 0); c.lineTo(-42, 13); c.fill();
      c.fillStyle = '#e25f8c'; c.beginPath(); c.moveTo(-10, -12); c.lineTo(2, -24); c.lineTo(10, -12); c.fill();
      c.fillStyle = '#ffd3e6'; for (let i = 0; i < 4; i++) { circle(c, -12 + i * 7, 4 - i % 2 * 7, 2.6); c.fill(); }
      c.fillStyle = '#fff'; circle(c, 17, -3, 4.5); c.fill(); c.fillStyle = '#231815'; circle(c, 18, -3, 2.4); c.fill();
      c.restore();
    },
    'sea+win'(c, e) {
      for (let i = 0; i < 3; i++) {
        const x = (i * 158 + e.now * 13) % (e.W + 100) - 50, y = e.sea + 4 + Math.sin(e.now * 1.7 + i * 2) * 4;
        c.save(); c.translate(x, y); c.rotate(Math.sin(e.now * 1.3 + i) * 0.07); c.scale(e.a, e.a);
        c.fillStyle = '#9cd3ea'; c.beginPath(); c.moveTo(-34, 0); c.lineTo(-22, 13); c.lineTo(24, 13); c.lineTo(36, 0); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(-26, -7); c.lineTo(28, -7); c.lineTo(38, 0); c.lineTo(20, 5); c.lineTo(-18, 5); c.fill();
        const b = Math.sin(e.now * 6 + i * 2) * 0.13;
        c.translate(0, -4); c.rotate(b);
        c.fillStyle = '#2c3446'; c.beginPath(); c.ellipse(0, -17, 12, 18, 0, 0, PI * 2); c.fill();
        c.beginPath(); c.ellipse(-12, -14, 3.5, 10, 0.4 + b * 2, 0, PI * 2); c.fill(); c.beginPath(); c.ellipse(12, -14, 3.5, 10, -0.4 + b * 2, 0, PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -13, 8, 12, 0, 0, PI * 2); c.fill();
        eyes(c, 0, -25, 4, 2.6, 0.4, 0.2);
        c.fillStyle = '#f2a63c'; c.beginPath(); c.moveTo(-3, -21); c.lineTo(3, -21); c.lineTo(0, -16); c.fill();
        c.restore();
      }
    },
    'cat+win'(c, e) {
      const x = e.W * 0.13, y = e.roof(0), s = e.a * 1.15;
      miniCat(c, x, y - 7 * s, s, '#d98a45', 0);
      c.fillStyle = '#c8324a'; c.beginPath(); c.moveTo(x - 27 * s, y - 15 * s); c.lineTo(x + 27 * s, y - 15 * s); c.lineTo(x + 38 * s, y + 2); c.lineTo(x - 38 * s, y + 2); c.fill();
      c.fillStyle = '#ffd3dc'; for (let i = 0; i < 5; i++) { circle(c, x + (i - 2) * 13 * s, y - 6 * s, 2.6 * s); c.fill(); }
      c.fillStyle = '#8a5a2c'; rr(c, x - 31 * s, y - 20 * s, 62 * s, 6 * s, 2); c.fill();
      c.fillStyle = '#f2a63c'; circle(c, x + 17 * s, y - 24 * s, 5 * s); c.fill(); // みかん
    },
    'fes+win'(c, e) {
      const x = e.W * 0.5, y = e.roof(2) + 2, s = e.a * 1.1;
      c.fillStyle = '#dff1fa'; c.strokeStyle = '#9cc8dd'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 36 * s, y); c.quadraticCurveTo(x - 13 * s, y - 24 * s, x - 7 * s, y - 50 * s); c.lineTo(x + 7 * s, y - 50 * s); c.quadraticCurveTo(x + 13 * s, y - 24 * s, x + 36 * s, y); c.closePath(); c.fill(); c.stroke();
      eyes(c, x, y - 27 * s, 6 * s, 3.4 * s, 0, 0.2);
      c.strokeStyle = '#6a9db5'; c.beginPath(); c.arc(x, y - 21 * s, 4 * s, 0.2, PI - 0.2); c.stroke();
      c.fillStyle = '#d6202a'; rr(c, x - 21 * s, y - 11 * s, 42 * s, 11 * s, 2); c.fill();
      text(c, '雪の一等', x, y - 5 * s, 8.5 * s + 0.1, '#fff');
    },
    'spring+win'(c, e) {
      const x = e.W * 0.27, y = e.roof(1) + 1, s = e.a, q = Math.sin(e.now * 1.5);
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = '#fff'; c.strokeStyle = '#a9c8da'; c.lineWidth = 2;
      circle(c, 0, -14, 15); c.fill(); c.stroke(); circle(c, 0, -37, 12); c.fill(); c.stroke();
      eyes(c, 0, -38, 4.5, 2.7, q, 0);
      c.fillStyle = '#ff9fca'; for (let i = 0; i < 5; i++) { circle(c, Math.cos(i * 1.257 + 0.3) * 5, -51 + Math.sin(i * 1.257 + 0.3) * 5, 4); c.fill(); }
      c.fillStyle = '#ffe14a'; circle(c, 0, -51, 3); c.fill();
      c.fillStyle = '#8fd4ff'; c.beginPath(); c.ellipse(13, -40 + (e.now * 12) % 14, 2.2, 3.6, 0, 0, PI * 2); c.fill(); // 汗
      c.restore();
      text(c, q > 0 ? 'さむい' : 'あつい', x + 34, y - 42, 12, q > 0 ? '#2f86e8' : '#e0563a', { stroke: '#fff', sw: 4 });
    },
    'hole+sea'(c, e) {
      const x = e.W * HOLE_X, y = e.sea + 9;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const r = (46 - i * 9) * e.a, a = e.now * (3 + i) + i;
        c.strokeStyle = i % 2 ? '#fff' : '#bfe6ff'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(x, y + i * 3.5, Math.max(1, r), Math.max(1, r * 0.3), 0, a, a + 4.4); c.stroke();
      }
      const a = e.now * 2.2, px = x + Math.cos(a) * 60, py = y + Math.sin(a) * 15;
      c.strokeStyle = '#8d97a3'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(px, py - 8); c.lineTo(px + 8, py - 26); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#2c3446'; rr(c, px - 10, py - 8, 20, 11, 4); c.fill(); text(c, '栓', px, py - 2, 9, '#fff');
    },
    'cat+hole'(c, e) {
      const x = e.W * HOLE_X + 47, y = e.g - 2;
      c.save(); c.translate(x, y); c.rotate(-0.2 - Math.abs(Math.sin(e.now * 0.9)) * 0.22);
      miniCat(c, 0, 0, 1.15 * e.a, '#4b4b55', 0);
      c.restore();
      if (Math.sin(e.now * 0.9 + 1) > 0) text(c, 'ふかい', x + 20, y - 58, 12, '#3a2a55', { stroke: '#fff', sw: 4 });
    },
    'hole+moon'(c, e) {
      const x = e.W * HOLE_X, y = e.g - 7, up = (Math.sin(e.now * 1.1) * 0.5 + 0.5) * 24 * e.a;
      const g = c.createLinearGradient(0, y, 0, y - 110);
      g.addColorStop(0, 'rgba(255,240,150,.6)'); g.addColorStop(1, 'rgba(255,240,150,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x - 52, y - 110); c.lineTo(x + 52, y - 110); c.lineTo(x + 22, y); c.fill();
      c.beginPath(); c.rect(x - 40, y - 90, 80, 92); c.clip();
      c.fillStyle = '#ffe98f'; circle(c, x, y + 10 - up, 18); c.fill();
      eyes(c, x, y + 4 - up, 6, 3.2, Math.sin(e.now * 1.6), -0.2);
    }
  };

  // 化学反応が起きた直後、その絵だけを空のまんなかに大きく見せる丸い窓
  // [絵をかく幅, 中心x, 中心y, 倍率, 時刻のずらし, 空の色(0:昼 1:夜 2:あらし 3:春 4:冬)]。店の屋根と海面の高さは 200
  const SPOTS = {
    'moon+sea': [390, 254, 172, 1.7, 0, 0], 'cat+fes': [150, 75, 176, 1.15, 0, 0], 'cat+sea': [390, 255, 184, 2, 0, 0], 'cat+moon': [390, 306, MOON_Y - 22, 1.7, 0.5, 1],
    'cat+tis': [390, 117, 170, 1.8, 0, 0], 'fes+sea': [390, 238, 176, 1.6, 0, 0], 'fes+night': [170, 85, 105, 1.15, 0, 1], 'moon+night': [390, 200, 172, 1.9, 0, 1],
    'cat+night': [170, 85, 95, 1.3, 2, 1], 'sea+wind': [200, 100, 176, 1.4, 0, 2], 'tis+wind': [200, 100, 130, 1.3, 0, 0], 'fes+spring': [390, 281, 172, 1.7, 0.2, 3],
    'cat+spring': [390, 349, 172, 1.9, 0, 3], 'spring+wind': [200, 100, 140, 1.3, 0, 3], 'sea+spring': [120, 60, 160, 1.3, 0.8, 3], 'sea+win': [150, 78, 183, 1.25, 6.5, 4],
    'cat+win': [390, 51, 178, 1.7, 0, 4], 'fes+win': [390, 195, 176, 1.8, 0, 4], 'spring+win': [390, 114, 170, 1.8, 0, 4], 'hole+sea': [390, 164, 204, 1.25, 0, 0],
    'cat+hole': [390, 192, 168, 1.5, 0, 0], 'hole+moon': [390, 164, 162, 1.6, 0.6, 1]
  };
  const SPOT_T = 1.8; // 見せておく秒数
  function spot(c, key, x, y, r, t, label) {
    const p = SPOTS[key], f = REACT_ART[key];
    if (!p || !f || t < 0 || t > SPOT_T) return;
    const q = clamp(t / 0.28, 0, 1), k = Math.min(1 - Math.pow(1 - q, 2) + Math.sin(q * PI) * 0.18, clamp((SPOT_T - t) / 0.2, 0, 1));
    if (k <= 0.01) return;
    const now = p[4] + t, sea = key.indexOf('sea') >= 0, hole = key.indexOf('hole') >= 0 && !sea, sky = [['#62b9e8', '#e6f7f2'], ['#1b1550', '#5a4a9c'], ['#5d7186', '#a9bccb'], ['#8ed2ee', '#ffe3ef'], ['#8fc6e6', '#f2fbff']][p[5]];
    c.save(); c.translate(x, y); c.scale(k, k);
    c.save(); c.rotate(t * 0.7); c.fillStyle = 'rgba(255,225,74,.85)'; c.beginPath(); // うしろの光
    for (let i = 0; i < 14; i++) { const a = i * PI / 7; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a + 0.13) * r * 1.24, Math.sin(a + 0.13) * r * 1.24); c.lineTo(Math.cos(a + 0.26) * r, Math.sin(a + 0.26) * r); }
    c.fill(); c.restore();
    c.fillStyle = '#b3202a'; circle(c, 0, 0, r + 8); c.fill();
    c.fillStyle = '#ffe14a'; circle(c, 0, 0, r + 5); c.fill();
    c.save(); circle(c, 0, 0, r); c.clip();
    const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
    const s = p[3] * r / 84; c.scale(s, s); c.translate(-p[1], -p[2]);
    const water = (top, col) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(p[1] - 120, 420);
      for (let i = -120; i <= 120; i += 8) c.lineTo(p[1] + i, top + Math.sin(i * 0.07 + t * 3) * 3);
      c.lineTo(p[1] + 120, 420); c.closePath(); c.fill();
    };
    if (sea) water(198, '#2f86e8');
    else { c.fillStyle = hole ? '#b98d5c' : '#7d5140'; c.fillRect(p[1] - 120, hole ? 190 : 199, 240, 220); }
    if (hole) { c.fillStyle = '#8a6a4c'; c.beginPath(); c.ellipse(164, 200, 35, 10, 0, 0, PI * 2); c.fill(); c.fillStyle = '#17131d'; c.beginPath(); c.ellipse(164, 201, 30, 7.5, 0, 0, PI * 2); c.fill(); }
    const mn = key === 'cat+moon' ? [328, MOON_Y, 23] : key === 'moon+night' ? [174, 147, 12] : null;
    if (mn) { c.fillStyle = 'rgba(255,240,160,.35)'; circle(c, mn[0], mn[1], mn[2] * 1.4); c.fill(); c.fillStyle = '#ffe98f'; circle(c, mn[0], mn[1], mn[2]); c.fill(); eyes(c, mn[0], mn[1] - 2, mn[2] * 0.32, mn[2] * 0.16, 0.4, 0.3); }
    c.save(); f(c, { now, t, top: 0, g: hole ? 207 : 300, W: p[0], ts: 1, a: 1, sea: 200, roof: () => 200 }); c.restore();
    if (sea && key !== 'hole+sea') water(205, 'rgba(47,134,232,.6)');
    c.restore();
    if (label) { // 点は、窓の下のリボンにまとめる
      const w = textW(c, label, 22) + 34;
      c.fillStyle = '#b3202a'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, -w / 2, r - 14, w, 32, 16); c.fill(); c.stroke();
      text(c, label, 0, r + 3, 22, '#ffe14a');
    }
    c.restore();
  }

  // 海の高さ（店の高さと同じものさし）。1つ目で、店の屋根の近くまで来る。届いた直後は、大波でもう一段あがる
  const SEA_FRONT = 0.5; // 手前の水は、この割合の高さ。1つ目で、看板の下まで
  // tide:潮の高さ 0〜1。海の異変が起きていない間は 0 になり、水位が4割まで引く（店と品物がよく見える）
  const LOW_TIDE = 0.4;
  function seaRise(list, now, tide) {
    let v = 0, n = 0, sw = 0;
    for (const o of list) {
      if (o.type !== 'sea') continue;
      const t = now - o.born;
      v += clamp(t / 0.8, 0, 1) * (n++ ? 9 : 74);
      if (!o.mini) sw = Math.max(sw, (o.show ? 44 : 28) * Math.sin(clamp((t - (o.show ? 1.3 : 0.25)) / 1.1, 0, 1) * PI)); // はじめての海は、大波がくずれてから
    }
    return Math.min(v, 116) * (LOW_TIDE + (1 - LOW_TIDE) * (tide === undefined ? 1 : tide)) + sw;
  }

  // 町が育つと、店のうしろに建物がふえる（1:町 2:市 3:県 4:国）。t は育ってからの時間
  const BUILD = [[0.27, 92, 30, 1], [0.64, 86, 34, 1], [0.94, 98, 28, 1], [0.08, 124, 30, 2], [0.45, 112, 34, 2], [0.81, 130, 30, 2]];
  function skyline(c, lv, t, now, ground, W, ts, lit) {
    const grow = (need, wait) => { // にょきっと生える
      if (need !== lv) return 1;
      const q = clamp((t - wait) / 0.5, 0, 1);
      return q <= 0 ? 0 : q < 1 ? 1 - Math.pow(1 - q, 2) + Math.sin(q * PI) * 0.14 : 1;
    };
    const win = lit ? '#ffe28a' : '#f2fafc';
    const castle = () => { // 国になると、金の城。気球の札より左で、町の名前より下におさめる
      const k = grow(4, 0.2), x = W * 0.15, s = Math.min(ts, 1.3, Math.max(0.7, (ground - 150) / 174)) * k;
      if (k > 0) {
        c.save(); c.translate(x, ground); c.scale(s, s);
        for (let i = 0; i < 4; i++) {
          const w = 42 - i * 8, y = -66 - i * 24;
          c.fillStyle = '#fff3d0'; c.fillRect(-w, y - 24, w * 2, 26);
          c.fillStyle = win; for (const q of [-0.5, 0, 0.5]) c.fillRect(w * q - 3, y - 15, 6, 9);
          c.fillStyle = '#e0a21c'; c.beginPath(); c.moveTo(-w - 11, y - 20); c.quadraticCurveTo(-w * 0.6, y - 26, -w * 0.5, y - 36); c.lineTo(w * 0.5, y - 36); c.quadraticCurveTo(w * 0.6, y - 26, w + 11, y - 20); c.closePath(); c.fill();
        }
        eyes(c, 0, -149, 6, 3.6, Math.sin(now * 0.6), 0.5);
        c.restore();
      }
    };
    if (lv >= 3) { // 県になると、福引きタワー
      const k = grow(3, 0.1), x = W * 0.6, h = 158 * Math.min(ts, Math.max(0.7, (ground - 150) / 158)) * k, w = 27 * ts;
      if (k > 0) {
        c.strokeStyle = '#d9553f'; c.lineWidth = 3.5; c.beginPath();
        c.moveTo(x - w, ground); c.quadraticCurveTo(x - w * 0.25, ground - h * 0.5, x, ground - h); c.quadraticCurveTo(x + w * 0.25, ground - h * 0.5, x + w, ground);
        for (let i = 2; i < 8; i++) { const q = i / 9, r = w * Math.pow(1 - q, 2); c.moveTo(x - r, ground - h * q); c.lineTo(x + r, ground - h * q); }
        c.stroke();
        c.fillStyle = '#fff'; rr(c, x - 17 * ts, ground - h * 0.68, 34 * ts, 15 * ts, 5); c.fill(); c.stroke();
        eyes(c, x, ground - h * 0.68 + 7.5 * ts, 6 * ts, 3.4 * ts, Math.sin(now * 0.8 + 1), 0.4);
        c.fillStyle = Math.sin(now * 4) > 0 ? '#ffe14a' : '#ff8a6a'; circle(c, x, ground - h, 5 * ts); c.fill();
      }
    }
    for (let i = BUILD.length - 1; i >= 0; i--) {
      const b = BUILD[i];
      if (lv < b[3]) continue;
      const k = grow(b[3], (i % 3) * 0.2);
      if (k <= 0) continue;
      const w = b[2] * ts, h = b[1] * ts * k, x = W * b[0] - w / 2, y = ground - h;
      c.fillStyle = ['#b9c8da', '#dcc6b2', '#c2d3bd', '#a7b6d2', '#d2b8c8', '#b0c6c8'][i]; rr(c, x, y, w, h + 6, 4); c.fill();
      c.fillStyle = 'rgba(40,40,70,.14)'; c.fillRect(x + w * 0.78, y + 3, w * 0.22, h);
      c.fillStyle = win;
      for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) if ((r * 3 + q + i) % 5) c.fillRect(x + w * (0.14 + q * 0.27), y + (22 + r * 12) * ts, w * 0.17, 7 * ts);
      if (Math.sin(now * 0.8 + i * 1.9) > -0.95) eyes(c, x + w / 2, y + 11 * ts, 5.5 * ts, 3 * ts, Math.sin(now * 0.7 + i), 0.6); // 建物にも目がある
    }
    if (lv >= 4) castle(); // ビルに隠れないように、最後にかく
  }

  // 遠くの家なみと電線。空がさびしくならないように、うすい色でかく。電線の鳥は、重い景品が落ちるとおどろいて飛び、またもどる
  const FAR = [[-0.02, 46, 84, 0], [0.09, 40, 98, 1], [0.2, 52, 86, 0], [0.33, 38, 104, 1], [0.43, 54, 88, 0], [0.57, 42, 100, 0], [0.68, 50, 85, 1], [0.8, 44, 103, 0], [0.91, 52, 90, 1]];
  function farTown(c, now, ground, W, ts, dusk, env) {
    const rgb = Math.round(84 + 46 * dusk) + ',' + Math.round(140 - 66 * dusk) + ',' + Math.round(172 - 34 * dusk);
    FAR.forEach((f, i) => {
      const x = W * f[0], w = f[1], y = ground - f[2] * ts;
      c.fillStyle = 'rgba(' + rgb + ',' + (i % 2 ? 0.3 : 0.4) + ')';
      c.beginPath(); c.moveTo(x, ground); c.lineTo(x, y);
      if (f[3]) { c.lineTo(x + w * 0.2, y); c.lineTo(x + w * 0.2, y - 7); c.lineTo(x + w * 0.5, y - 7); c.lineTo(x + w * 0.5, y); c.lineTo(x + w, y); } // ビルと屋上の小屋
      else { c.lineTo(x - 4, y); c.lineTo(x + w / 2, y - 15); c.lineTo(x + w + 4, y); c.lineTo(x + w, y); }
      c.lineTo(x + w, ground); c.closePath(); c.fill();
      c.fillStyle = dusk > 0.5 ? 'rgba(255,226,140,.8)' : 'rgba(255,255,255,.4)';
      for (let k = 0; k < 2; k++) if ((i + k) % 3) c.fillRect(x + w * (0.22 + k * 0.36), y + 7, 7, 6);
    });
    const py = ground - 112 * ts, x0 = W * 0.24, x1 = W * 0.79;
    c.strokeStyle = 'rgba(' + rgb + ',.75)'; c.lineWidth = 3; c.beginPath();
    for (const x of [x0, x1]) { c.moveTo(x, ground); c.lineTo(x, py - 8); c.moveTo(x - 10, py); c.lineTo(x + 10, py); }
    c.stroke(); c.lineWidth = 1.3; c.beginPath();
    c.moveTo(-20, py + 6); c.quadraticCurveTo(W * 0.1, py + 12, x0, py); c.quadraticCurveTo((x0 + x1) / 2, py + 28, x1, py); c.quadraticCurveTo(W * 0.92, py + 10, W + 20, py + 4); c.stroke();
    const ft = env && env.hopS ? (now - env.hopAt) / 2.6 : 9;
    for (let i = 0; i < 3; i++) {
      const u = [0.42, 0.54, 0.62][i], fly = ft > 0 && ft < 1 ? Math.sin(ft * PI) : 0, x = x0 + (x1 - x0) * u + fly * (i - 0.6) * 34, y = py + 56 * u * (1 - u) - fly * (34 + i * 9);
      c.fillStyle = '#4a5570'; c.beginPath(); c.ellipse(x, y - 5, 4.5, 5.5, 0, 0, PI * 2); c.fill();
      if (fly > 0.02) { // はばたく
        const f = Math.sin(now * 32 + i * 2) * 7;
        c.beginPath(); c.moveTo(x - 2, y - 7); c.lineTo(x - 12, y - 7 - f); c.lineTo(x - 3, y - 2); c.moveTo(x + 2, y - 7); c.lineTo(x + 12, y - 7 - f); c.lineTo(x + 3, y - 2); c.fill();
      }
      eyes(c, x, y - 7, 1.9, 1.5, Math.sin(now * 0.9 + i * 2), 0.2);
      c.fillStyle = '#f2a63c'; c.fillRect(x - 1, y - 5, 2, 2.4);
    }
  }

  // 店先の品物（やおや・とうふ・ふとん・めがね・でんき の順）。(x, y) は足もとのまんなか。テレビには、いちばん新しい景品がうつる
  function ware(c, i, x, y, q, now, last, lk) { // lk:大めがねが見ている向き（ほしい玉のほう）
    c.save(); c.translate(x, y); c.scale(q, q);
    if (i === 0) { // 大根とトマトの箱
      c.fillStyle = '#4f9d4a'; for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(9 + a * 9, -25, 2.5, 6, a, 0, PI * 2); c.fill(); }
      c.fillStyle = '#fff'; rr(c, 4, -22, 10, 20, 5); c.fill(); eyes(c, 9, -15, 2.4, 1.7, Math.sin(now), 0.2);
      c.fillStyle = '#e0453a'; for (const a of [-15, -5]) { circle(c, a, -11, 5.5); c.fill(); }
      c.fillStyle = '#b5793f'; c.fillRect(-21, -8, 42, 8); c.fillStyle = '#8a5a2c'; c.fillRect(-21, -4.5, 42, 1.5);
    } else if (i === 1) { // とうふ。ずっとぷるぷるしている
      const j = Math.sin(now * 7) * 0.8;
      c.fillStyle = '#5c86b8'; rr(c, -20, -5, 40, 5, 2); c.fill();
      c.fillStyle = '#d9e2ea'; c.beginPath(); c.moveTo(-15 + j, -22); c.lineTo(15 + j, -22); c.lineTo(16, -5); c.lineTo(-16, -5); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-15 + j, -22, 30, 6);
      eyes(c, j * 0.5, -12, 5, 2.5, 0, 0.3);
    } else if (i === 2) { // つまれたふとん。寝息でふくらむ
      const b = Math.sin(now * 1.8) * 1.2;
      for (let k = 0; k < 3; k++) { c.fillStyle = ['#7b9fd6', '#f0c86a', '#e88bab'][k]; rr(c, -20, -8 - k * 7 - (k > 1 ? b : 0), 40, 8 + (k > 1 ? b : 0), 4); c.fill(); }
      c.fillStyle = '#fff'; rr(c, -17, -28 - b, 16, 7, 3.5); c.fill();
    } else if (i === 3) { // 客を見ている大めがね
      c.fillStyle = '#b98d5c'; c.fillRect(-20, -4, 40, 4); c.fillRect(-2, -10, 4, 8);
      eyes(c, 0, -16, 9.5, 7, lk ? lk[0] : Math.sin(now * 0.8), lk ? lk[1] : Math.sin(now * 0.5) * 0.5);
      c.strokeStyle = '#5b3fa0'; c.lineWidth = 2.6; circle(c, -9.5, -16, 8); c.stroke(); circle(c, 9.5, -16, 8); c.stroke();
    } else { // テレビ
      const p = last && PRIZES[last.type], hot = last && now - last.born < 2.4 && Math.sin(now * 13) > 0;
      c.strokeStyle = '#454a58'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, -31); c.lineTo(0, -24); c.lineTo(7, -31); c.stroke();
      c.fillStyle = '#454a58'; rr(c, -20, -25, 40, 23, 4); c.fill(); c.fillRect(-14, -3, 5, 3); c.fillRect(9, -3, 5, 3);
      c.fillStyle = hot ? '#d6202a' : p ? p.col : '#9fe6d6'; rr(c, -17, -22, 29, 17, 3); c.fill();
      if (p) text(c, hot ? '速報' : p.k, -2.5, -13, hot ? 11 : 14, hot ? '#fff' : p.ink); else eyes(c, -2.5, -14, 5.5, 3, Math.sin(now * 0.7), 0.2);
      c.fillStyle = '#ffcf3d'; circle(c, 16, -18, 1.8); c.fill(); circle(c, 16, -12, 1.8); c.fill();
    }
    c.restore();
  }

  // talk: { i: 店の番号, t: たった時間 } がある間、店の人が顔を出す
  // env: { dusk: 夕焼けの濃さ 0〜1, shut: シャッターの閉まりぐあい 0〜1, lv: 町の育ち 0〜4, lvT: 育ってからの秒 }
  function town(c, list, now, top, ground, W, reacts, talk, env) {
    const ts = scaleOf(ground), dusk = env ? env.dusk : 0, shut = env ? env.shut : 0;
    fallH = Math.max(330, ground - top);
    const by = k => list.filter(o => o.type === k);
    const slot = (k, n) => { // 絵に出すのは新しい n 個。置き場所は動かさず、古いものと入れかわる
      const a = by(k), s = [];
      for (let i = Math.max(0, a.length - n); i < a.length; i++) s[i % n] = a[i];
      return s;
    };
    const room = ground - top - 82, mid = roofY(ground, 2); // 上の点の帯から地面までの高さと、まんなかの店の屋根
    const swell = (k, n, q, max) => 1 + Math.min(max, Math.max(0, by(k).length - n) * q); // 置き場所が足りなくなったら、でかくなる
    const nights = by('night');
    let dark = 0;
    for (const n of nights) dark += 0.45 * clamp((now - n.born) / 0.6, 0, 1);
    dark = Math.min(0.82, dark);

    let g = c.createLinearGradient(0, top, 0, ground);
    g.addColorStop(0, '#62b9e8'); g.addColorStop(0.7, '#cdeef2'); g.addColorStop(1, '#fff3cf');
    c.fillStyle = g; c.fillRect(-20, top - 20, W + 40, ground - top + 20);
    if (dusk > 0.01) { // 閉店が近づくと夕焼け
      c.globalAlpha = Math.min(1, dusk);
      g = c.createLinearGradient(0, top, 0, ground);
      g.addColorStop(0, '#5b5aa8'); g.addColorStop(0.42, '#d77a98'); g.addColorStop(0.78, '#ffae66'); g.addColorStop(1, '#ffe39a');
      c.fillStyle = g; c.fillRect(-20, top - 20, W + 40, ground - top + 20);
      const sx = W * 0.2, sy = ground - (150 - 62 * dusk) * ts, sr = 25 * ts;
      c.fillStyle = 'rgba(255,225,140,.3)'; circle(c, sx, sy, sr * 1.6); c.fill();
      c.fillStyle = '#ff6a45'; circle(c, sx, sy, sr); c.fill();
      c.globalAlpha = 1;
    }
    farTown(c, now, ground, W, ts, clamp(dusk, 0, 1), env);
    if (dark > 0) {
      c.globalAlpha = dark;
      c.fillStyle = '#150f45'; c.fillRect(-20, top - 20, W + 40, ground - top + 20);
      c.fillStyle = '#fff6c4';
      for (let i = 0; i < 46; i++) {
        const x = (i * 97.3) % W, y = top + 30 + (i * 53.7) % Math.max(40, ground - top - 90);
        circle(c, x, y, 0.9 + 0.8 * Math.abs(Math.sin(now * 1.5 + i))); c.fill();
      }
      c.globalAlpha = 1;
    }
    // 雲
    c.fillStyle = 'rgba(255,255,255,' + (0.75 - dark * 0.7) + ')';
    for (let i = 0; i < 3; i++) {
      const x = ((i * 160 + now * 6) % (W + 120)) - 60, y = top + 62 + i * 24 * ts;
      circle(c, x, y, 12); c.fill(); circle(c, x + 14, y - 5, 15); c.fill(); circle(c, x + 30, y, 11); c.fill();
    }

    if (env && env.lv) skyline(c, env.lv, env.lvT, now, ground, W, ts, dark > 0.2 || dusk > 0.5);

    // 月
    const moonBig = swell('moon', 6, 0.06, 0.5);
    slot('moon', 6).forEach((m, i) => {
      let x = W - 62 - (i % 4) * 78, y = top + MOON_Y + (i % 2) * 24 + (i > 3 ? 40 : 0), r = 23 * Math.sqrt(ts) * moonBig;
      const st = m.show ? now - m.born : 9;
      if (st < 1.75) { // はじめての月は、空のまんなかに大きく降ってから、いつもの場所へのぼる
        const roof = roofY(ground, 2), q = clamp((st - 1.25) / 0.5, 0, 1), k = 1 - q * q * (3 - 2 * q);
        x += (W * 0.46 - x) * k; y += ((top + 78 + roof) / 2 - y) * k; r += (clamp((roof - top - 78) / 2 - 12, r, r * 3) - r) * k;
      }
      if (env && env.cut) y += 34; // タイトルでは、題名の字にかからない高さへ
      if (env && env.duck) y += env.duck; // お知らせの札が出ている間は、顔がかくれないように少し下へよける（ねこがぶらさがっているときは、はなれてしまうので動かさない）
      y += fallY(m, now);
      c.save(); squish(c, m, now, x, y + r);
      c.fillStyle = 'rgba(255,240,160,.35)'; circle(c, x, y, r * 1.45); c.fill();
      c.fillStyle = '#ffe98f'; circle(c, x, y, r); c.fill();
      c.fillStyle = '#e9c95a'; circle(c, x - r * 0.45, y + r * 0.45, r * 0.18); c.fill(); circle(c, x + r * 0.55, y - r * 0.4, r * 0.13); c.fill();
      eyes(c, x, y - 2, r * 0.32, r * 0.15, Math.sin(now), 0.3);
      noshi(c, x - r * 0.8, y + r * 0.8, '景品'); // 右下だと、屋根の上の人に重なる
      c.restore();
    });

    // 山。てっぺんは町の名前の下におさめ、目は屋根より上に出す
    const ms = Math.min(ts, Math.max((58 * ts + 24) / 90, (ground - top - 150) / 150));
    slot('gold', 5).forEach((m, i) => {
      const x = W * [0.56, 0.86, 0.36, 0.7, 0.18][i], b = ground + 2 + fallY(m, now) * 1.3, jel = m.v === 4 ? Math.sin(now * 6) * 0.035 : 0, h = (150 - (i % 3) * 14) * ms * (1 + jel), w = 118 * ts * (1 - jel), mt = MTS[m.v || 0];
      const near = clamp((now - m.born) / 1.1, 0, 1);
      if (near < 1) { c.fillStyle = 'rgba(15,8,35,' + 0.5 * near + ')'; c.fillRect(-20, top - 20, W + 40, ground - top + 20); } // 山のかげで、空が暗くなる
      c.save();
      if (m.show) { // 一等の山は、町より大きいまま落ちてきて、2.3秒すぎに、ぎゅっと町の大きさにちぢむ
        const q = clamp((now - m.born - 2.3) / 0.55, 0, 1), k = 1 - q * q * (3 - 2 * q), s = 1 + (clamp((room - 24) / ((150 - (i % 3) * 14) * ms + (m.v === 4 || m.v === 5 ? 48 : 0)), 1, 1.9) - 1) * k;
        if (k > 0) { c.translate(x + (W * 0.5 - x) * k, ground); c.scale(s, s); c.translate(-x, -ground); }
      }
      squish(c, m, now, x, ground);
      if (m.v === 4) { // プリン山のさくらんぼ
        c.strokeStyle = '#4d7a35'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, b - h - 14); c.quadraticCurveTo(x + 3, b - h - 30, x + 14, b - h - 34); c.stroke();
        c.fillStyle = '#e0283c'; circle(c, x, b - h - 9, 11); c.fill(); c.fillStyle = '#ffb3bb'; circle(c, x - 4, b - h - 13, 3); c.fill();
      }
      if (m.v === 2) for (let k = 0; k < 5; k++) { // 火山のけむり
        const q = (now * 0.3 + k / 5) % 1;
        c.fillStyle = 'rgba(120,95,95,' + (1 - q) * 0.7 + ')'; circle(c, x + Math.sin(q * 5 + k) * 10 + q * 16, b - h - q * 46, 6 + q * 13); c.fill();
      }
      if (m.v === 3) for (let k = 0; k < 4; k++) { // ゴミ山のハエ
        c.fillStyle = '#333'; circle(c, x + Math.cos(now * 3 + k * 1.7) * 30, b - h - 6 + Math.sin(now * 4.3 + k * 2) * 15, 2); c.fill();
      }
      if (m.v === 5) { // 磁石山のてっぺんの磁石と、寄ってくる釘
        const my = b - h - 30;
        c.lineWidth = 10; c.strokeStyle = '#d6202a'; c.beginPath(); c.moveTo(x - 14, my - 8); c.lineTo(x - 14, my + 8); c.arc(x, my + 8, 14, PI, 0, true); c.lineTo(x + 14, my - 8); c.stroke();
        c.fillStyle = '#fff'; c.fillRect(x - 19, my - 16, 10, 9); c.fillRect(x + 9, my - 16, 10, 9);
        c.strokeStyle = '#59636e'; c.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) { const q = (now * 0.5 + k / 4) % 1, a = -2.6 + k * 0.7, d = 62 - q * 42; c.beginPath(); c.moveTo(x + Math.cos(a) * d, my + Math.sin(a) * d); c.lineTo(x + Math.cos(a) * (d + 9), my + Math.sin(a) * (d + 9)); c.stroke(); }
      }
      if (m.v === 6 && near >= 1 && !(m.show && now - m.born < 2.9)) c.globalAlpha = clamp(0.6 + Math.sin(now * 1.3) * 0.6, 0.12, 1); // かくれ山
      c.fillStyle = mt.col;
      c.beginPath(); c.moveTo(x - w, b); c.quadraticCurveTo(x - w * 0.35, b - h * 0.55, x - 16, b - h);
      c.lineTo(x + 16, b - h); c.quadraticCurveTo(x + w * 0.35, b - h * 0.55, x + w, b); c.closePath(); c.fill();
      c.fillStyle = mt.cap;
      c.beginPath(); c.moveTo(x - 16, b - h); c.lineTo(x + 16, b - h); c.lineTo(x + 34 * ts, b - h * 0.74);
      c.lineTo(x + 16 * ts, b - h * 0.8); c.lineTo(x, b - h * 0.71); c.lineTo(x - 15 * ts, b - h * 0.8); c.lineTo(x - 34 * ts, b - h * 0.74);
      c.closePath(); c.fill();
      eyes(c, x, b - h * 0.69, 13 * ts, 6 * ts, Math.sin(now * 0.7 + i), 0.5); // 目も口も、屋根より上に出す
      c.strokeStyle = '#2d4f2c'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, b - h * 0.635, 6 * ts, 0.2, PI - 0.2); c.stroke();
      c.globalAlpha = 1;
      noshi(c, x + Math.max(30 * ts, 37), b - Math.max(h * 0.5, 58 * ts + 26), '一等'); // 札が屋根にかくれない高さに
      c.restore();
    });

    // 海（水位が上がる）
    const seas = by('sea');
    let lv = 0, front = 0; // 店のうしろの水位と、店の前の水位
    if (seas.length) {
      front = seaRise(seas, now, env ? env.tide : 1) * ts * SEA_FRONT;
      lv = seaRise(seas, now, env ? env.tideB : 1) * ts; // 海を流れる化学反応の絵があるときは、うしろだけ引かない
      for (const o of seas) if (o.show) bigWave(c, now - o.born, now, W, ground, room);
      for (let k = 0; k < 2; k++) {
        c.fillStyle = k ? 'rgba(38,112,205,.92)' : 'rgba(120,195,240,.8)';
        c.beginPath(); c.moveTo(-20, ground);
        for (let x = -20; x <= W + 20; x += 10) c.lineTo(x, ground - lv + k * 8 + Math.sin(x * 0.045 + now * (k ? 2 : -1.5)) * 4);
        c.lineTo(W + 20, ground); c.closePath(); c.fill();
      }
      for (let i = 0; i < Math.min(4, seas.length + 1); i++) { // さかなが跳ねる
        const p = (now * 0.35 + i * 0.37) % 1, x = (i * 131 + 40 + p * 60) % W, y = ground - lv - Math.sin(p * PI) * 26;
        c.save(); c.translate(x, y); c.rotate(-0.8 + p * 1.6);
        c.fillStyle = '#ff8b5e'; c.beginPath(); c.ellipse(0, 0, 9, 5, 0, 0, PI * 2); c.fill();
        c.beginPath(); c.moveTo(-7, 0); c.lineTo(-14, -5); c.lineTo(-14, 5); c.fill();
        c.restore();
      }
    }

    // 巨大ねこ（屋根のうしろから）
    const catBig = swell('cat', 4, 0.05, 0.3);
    slot('cat', 4).forEach((k, i) => {
      const r = 34 * ts * catBig, x = W * [0.74, 0.3, 0.93, 0.5][i], y = ground - 40 * ts - r + fallY(k, now);
      c.save(); grand(c, k, now, x, ground, W * 0.52, ground, clamp(room / (118 * ts * catBig), 1, 2.3)); squish(c, k, now, x, ground);
      c.fillStyle = ['#9a6240', '#4b4b55', '#e8dccb', '#d98a45'][i];
      rr(c, x - r, y, r * 2, r + 46 * ts, 20); c.fill();
      c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * r * 0.52, y + r + 43 * ts, r * 0.36, r * 0.22, 0, 0, PI * 2); c.fill(); } // 降ってくるときに見える、足の先
      c.fillStyle = ['#9a6240', '#4b4b55', '#e8dccb', '#d98a45'][i];
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.95, y - r * 0.1); c.lineTo(x + s * r * 0.85, y - r * 1.25); c.lineTo(x + s * r * 0.15, y - r * 0.75); c.closePath(); c.fill(); }
      c.beginPath(); c.ellipse(x, y, r * 1.08, r * 0.88, 0, 0, PI * 2); c.fill();
      if (Math.sin(now * 0.9 + i * 2) > -0.93) eyes(c, x, y - 2, r * 0.42, r * 0.21, Math.sin(now * 0.8 + i), 0.6);
      c.fillStyle = '#ffb0b0'; circle(c, x, y + r * 0.26, r * 0.1); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5;
      for (const s of [-1, 1]) for (const q of [-0.1, 0.12]) { c.beginPath(); c.moveTo(x + s * r * 0.5, y + r * 0.3); c.lineTo(x + s * r * 1.25, y + r * (0.28 + q)); c.stroke(); }
      c.restore();
    });

    // 店
    const sw = W / 5;
    let last = null; // いちばん新しく着いた景品
    for (let i = list.length - 1; i >= 0 && !last; i--) if (now - list[i].born > (list[i].type === 'gold' ? 1.1 : 0.5)) last = list[i];
    SIGNS.forEach((s, i) => {
      const x = i * sw, h = s[2] * ts;
      c.save();
      const jt = env && env.hopS ? (now - env.hopAt - Math.abs(i - 2) * 0.05) / 0.42 : 9; // 重い景品が落ちると、店がまんなかから順にはね上がる
      if (jt > 0 && jt < 1) { const q = Math.sin(jt * PI); c.translate(x + sw / 2, ground - q * env.hopS * (1 + (i % 2) * 0.3)); c.rotate((i % 2 ? 1 : -1) * q * env.hopS * 0.0035); c.translate(-x - sw / 2, -ground); }
      const pt = env && env.tapI === i ? (now - env.tapAt) / 0.5 : 9; // つつかれた店は、ぷるんとゆれる
      if (pt > 0 && pt < 1) { const q = Math.sin(pt * PI * 3) * (1 - pt) * 0.14; c.translate(x + sw / 2, ground); c.scale(1 + q * 0.6, 1 - q); c.translate(-x - sw / 2, -ground); }
      c.fillStyle = ['#f3e2c0', '#e9d3b4', '#f6ead2', '#e6d6c6', '#f1dcb8'][i]; c.fillRect(x + 1, ground - h, sw - 2, h);
      c.fillStyle = '#7d5140'; c.beginPath(); c.moveTo(x - 3, ground - h); c.lineTo(x + 8, ground - h - 12); c.lineTo(x + sw - 8, ground - h - 12); c.lineTo(x + sw + 3, ground - h); c.fill();
      if (i) { c.fillStyle = s[1]; c.fillRect(x + 6, ground - h + 5, sw - 12, 16); text(c, s[0], x + sw / 2, ground - h + 13.5, 12, '#fff'); }
      else { // 左はしの店は、前にお客さんが立つので、看板を屋根の上に出す。もとの場所は日よけ
        for (let q = 0; q < 6; q++) { c.fillStyle = q % 2 ? '#fff' : s[1]; c.fillRect(x + 6 + q * (sw - 12) / 6, ground - h + 5, (sw - 12) / 6 + 0.5, 16); }
        const sy0 = Math.max(h + 32, env && env.open ? 114 : 0), sy = ground - sy0 - Math.max(0, 174 - sy0) * ((env && env.signUp) || 0); // 営業中は、背の高いお客さんの頭より上に。頭に玉をのせている間は、もっと上へのびる
        c.fillStyle = '#5b3a24'; c.fillRect(x + 28, sy + 15, 3, ground - h - 11 - sy - 15); c.fillRect(x + sw - 17, sy + 15, 3, ground - h - 11 - sy - 15);
        c.fillStyle = s[1]; c.fillRect(x + 20, sy, sw - 26, 17); text(c, s[0], x + 20 + (sw - 26) / 2, sy + 9, 12.5, '#fff');
      }
      c.fillStyle = dark > 0.2 || dusk > 0.5 ? '#ffd977' : '#8fb9c4'; c.fillRect(x + 12, ground - h + 27, sw - 24, h - 27);
      c.fillStyle = 'rgba(70,40,30,.5)'; c.fillRect(x + sw / 2 - 1, ground - h + 27, 2, h - 27);
      if (shut < 1) { // 品物。海がくると、水面までぷかぷか浮く
        const fl = front, cut = (env && env.cut) || 0;
        let q0 = Math.min(ts, 1.12), shelf = clamp(h - 27 - 33 * q0, 0, 36); // 背の高い店では、注文の大きい吹き出し（地面から約36）にほとんどかくれない高さの棚に置く
        if (cut > shelf + 3) { shelf = cut - 1; q0 = Math.max(0.3, Math.min(q0, (h - 23 - shelf) / 30)); } // タイトルの説明の箱（高さ cut）にかくれるときは、箱の上に全部見える大きさで置く
        // w:浮いている度合い。浮くと少し小さくなって、水面から顔を出す（看板の字にはかからない高さまで）
        const w = clamp((fl - shelf - 6) / 14, 0, 1), q = q0 + (Math.min(q0, 0.46 * ts) - q0) * w, up = shelf + (clamp(fl - 9 * q, shelf, Math.max(shelf, h - 24 - 18 * q)) - shelf) * w;
        if (shelf > 4) { c.fillStyle = '#8a5a2c'; c.fillRect(x + 12, ground - shelf, sw - 24, 4); }
        // 品物も、いまの異変に合わせて動く（月で浮く・祭りではねる・台風でゆれる・冬でふるえる・春でうっとり）
        const on = k => !!(env && env.fx) && env.fx.indexOf(k) >= 0;
        const gx = (on('win') ? Math.sin(now * 46 + i) * 0.9 : 0) + (on('wind') ? Math.sin(now * 0.95) * -6 : 0);
        const gy = w * Math.sin(now * 2.4 + i * 1.3) * 2.5 - (on('moon') ? 6 + Math.sin(now * 2 + i * 1.4) * 3 : 0) - (on('fes') ? Math.abs(Math.sin(now * 3.7 + (i % 2) * 1.57)) * 6 : 0);
        const ga = w * Math.sin(now * 1.7 + i) * 0.12 + (on('wind') ? Math.sin(now * 11 + i) * 0.09 : 0) + (on('spring') ? Math.sin(now * 1.6 + i) * 0.14 : 0) + (on('moon') ? Math.sin(now * 1.2 + i * 2) * 0.12 : 0);
        c.save(); c.translate(x + sw / 2 + gx, ground - up + gy); if (ga) c.rotate(ga);
        ware(c, i, 0, 0, q, now, last, env && env.look); c.restore();
      }
      if (talk && talk.i === i) { // 店の人がのぞく
        const a = clamp(Math.min(talk.t * 7, ((talk.d || 2.4) - talk.t) * 6), 0, 1), hx = x + sw / 2, hy = ground - h + 27 + Math.min(17, (h - 27) * 0.55) + (1 - a) * 14;
        c.save(); c.beginPath(); c.rect(x + 2, ground - h + 22, sw - 4, h - 22); c.clip();
        c.fillStyle = s[1]; rr(c, hx - 15, hy + 8, 30, 40, 9); c.fill();
        c.fillStyle = '#ffdcb8'; circle(c, hx, hy, 14); c.fill();
        c.fillStyle = ['#d9d9df', '#2b2320', '#7a4a35', '#2b2320', '#e8b04a'][i]; c.beginPath(); c.arc(hx, hy - 2, 14, PI + 0.25, -0.25); c.closePath(); c.fill();
        eyes(c, hx, hy + 1, 5, 3.4, Math.sin(talk.t * 5), -0.5);
        if (i === 3) { c.strokeStyle = '#7b62b5'; c.lineWidth = 2; for (const q of [-5, 5]) { circle(c, hx + q, hy + 1, 5); c.stroke(); } }
        c.fillStyle = '#b3352a'; c.beginPath(); c.ellipse(hx, hy + 8, 3, 1.5 + Math.abs(Math.sin(talk.t * 14)) * 2.5, 0, 0, PI * 2); c.fill();
        c.restore();
      }
      if (shut > 0) { // 閉店のシャッター
        const wy = ground - h + 27, wh = (h - 27) * shut;
        c.fillStyle = '#b4bcc2'; c.fillRect(x + 10, wy, sw - 20, wh);
        c.fillStyle = 'rgba(60,70,80,.28)'; for (let q = 5; q < wh; q += 6) c.fillRect(x + 10, wy + q, sw - 20, 1.5);
        if (shut >= 1 && wh > 15) { c.fillStyle = '#fff'; c.fillRect(x + sw / 2 - 17, wy + wh / 2 - 8, 34, 16); text(c, '閉店', x + sw / 2, wy + wh / 2 + 0.5, 12, '#d6202a'); }
      }
      c.restore();
    });

    // 冬（屋根につもる）
    const wins = by('win');
    if (wins.length) {
      const a = clamp((now - wins[0].born) / 0.9, 0, 1), th = Math.min(20, 7 + wins.length * 3) * a;
      c.fillStyle = '#fff';
      SIGNS.forEach((s, i) => {
        const x = i * sw, y = ground - s[2] * ts - 12;
        c.beginPath(); c.moveTo(x - 3, y + 11); c.lineTo(x + 6, y - th * 0.6);
        c.quadraticCurveTo(x + sw / 2, y - th * 1.5, x + sw - 6, y - th * 0.6); c.lineTo(x + sw + 3, y + 11);
        for (let k = 4; k >= 0; k--) c.quadraticCurveTo(x + sw * (k + 0.5) / 5, y + (k % 2 ? 2 : 13), x + sw * k / 5, y + 6);
        c.fill();
      });
      for (let i = 0; i < Math.min(50, 22 + wins.length * 8); i++) {
        const y = top + 40 + (i * 43 + now * (26 + i % 4 * 9)) % Math.max(50, ground - top - 44), x = (i * 71 + Math.sin(now * 0.9 + i) * 16 + W) % W;
        circle(c, x, y, 1.8 + i % 3); c.fill();
      }
      slot('win', 3).forEach((s, i) => { // 雪だるま
        // タイトル（cut がある）では、屋根の上に立つ。地面だと説明の箱にかくれ、落ちてくる間も、白い山と題名の下の文字に重なって乱れに見える
        const ttl = !!(env && env.cut), u = (ttl ? [0.95, 0.37, 0.57] : [0.6, 0.79, 0.97])[i], x = W * u, foot = ttl ? roofY(ground, Math.floor(u * 5)) - 3 : ground, b = foot + fallY(s, now), q = 0.75 * ts;
        c.save(); grand(c, s, now, x, foot, W * 0.55, ground, clamp(room * 0.85 / (48 * q), 1, 3.2)); squish(c, s, now, x, foot);
        c.fillStyle = '#fff'; c.strokeStyle = '#a9c8da'; c.lineWidth = 1.5;
        circle(c, x, b - 12 * q, 13 * q); c.fill(); c.stroke(); circle(c, x, b - 31 * q, 10 * q); c.fill(); c.stroke();
        c.fillStyle = '#d6202a'; rr(c, x - 10 * q, b - 24 * q, 20 * q, 4 * q, 2); c.fill();
        c.fillStyle = '#4b6fa8'; c.fillRect(x - 6 * q, b - 47 * q, 12 * q, 8 * q); c.fillRect(x - 10 * q, b - 40 * q, 20 * q, 2.5 * q);
        eyes(c, x, b - 32 * q, 4 * q, 2.3 * q, Math.sin(now + i), 0);
        c.restore();
      });
    }

    // 穴（穴も空から降ってくる）
    slot('hole', 4).forEach((s, i) => {
      const x = W * [HOLE_X, 0.88, 0.66, 0.12][i], y = ground - 7 + fallY(s, now);
      // 落ちてくる間と、空に大きくあいている間は、正面を向いた丸い穴（flat 1）。地面につくと平たくなる（0）
      const k0 = grandK(s, now), fd = clamp((now - s.born) / 0.5, 0, 1), flat = Math.max(k0, 1 - fd * fd);
      c.save(); grand(c, s, now, x, ground - 7, W * 0.5, (top + 82 + mid) / 2, clamp((mid - top - 82) / 2 - 12, 35, 96) / 35);
      c.globalAlpha = 1 - flat;
      c.strokeStyle = '#a9794b'; c.lineWidth = 3; c.beginPath(); // はしご
      c.moveTo(x - 17, y); c.lineTo(x - 23, y - 31); c.moveTo(x - 6, y); c.lineTo(x - 12, y - 31);
      for (let k = 0; k < 3; k++) { c.moveTo(x - 19 - k * 2, y - 7 - k * 9); c.lineTo(x - 8 - k * 2, y - 7 - k * 9); }
      c.stroke(); c.globalAlpha = 1;
      c.fillStyle = '#8a6a4c'; c.beginPath(); c.ellipse(x, y, 35, 10 + 25 * flat, 0, 0, PI * 2); c.fill();
      c.fillStyle = '#17131d'; c.beginPath(); c.ellipse(x, y + 1 - flat, 30, 7.5 + 22.5 * flat, 0, 0, PI * 2); c.fill();
      if (flat > 0.05) { // 吸いこまれそうな、うず
        c.strokeStyle = 'rgba(150,120,200,' + 0.55 * flat + ')'; c.lineWidth = 1.8;
        for (let q = 0; q < 3; q++) { c.beginPath(); c.ellipse(x, y, 25 - q * 7, (25 - q * 7) * Math.max(0.25, flat), 0, now * 4 + q * 2, now * 4 + q * 2 + 3.6); c.stroke(); }
      }
      if (flat > 0.3 || Math.sin(now * 1.1 + i * 2) > -0.6) eyes(c, x + 6 * (1 - flat), y + 1, 5 + 4 * flat, 3 + 2.5 * flat, Math.sin(now * 2 + i), -0.3);
      c.restore();
    });

    // 春
    const sp = by('spring');
    slot('spring', 5).forEach((s, i) => {
      const q = [2, 4, 1, 3, 0][i], x = W * (q + 0.5) / 5, b = roofY(ground, q) + 1 + fallY(s, now); // 屋根の上に立つ。最初の1本は、お客さんにかくれない真ん中に
      c.save(); grand(c, s, now, x, roofY(ground, q) + 1, W * 0.5, mid + 1, clamp((mid - top - 82) / 66, 1, 2.8)); squish(c, s, now, x, b);
      c.fillStyle = '#7a4a35'; c.fillRect(x - 4, b - 30, 8, 34);
      c.fillStyle = '#ffb4d4';
      for (let k = 0; k < 6; k++) { circle(c, x + Math.cos(k * 1.05) * 17, b - 38 + Math.sin(k * 1.05) * 11, 13); c.fill(); }
      c.restore();
    });
    if (sp.length) {
      c.fillStyle = '#ff9fca';
      for (let i = 0; i < Math.min(40, 12 + sp.length * 8); i++) {
        const y = top + 40 + ((i * 41 + now * 32) % Math.max(50, ground - top - 40)), x = (i * 67 + Math.sin(now + i) * 20 + W) % W;
        c.beginPath(); c.ellipse(x, y, 4, 2.4, now * 2 + i, 0, PI * 2); c.fill();
      }
    }

    // ティッシュ
    slot('tis', 7).forEach((s, i) => {
      const q = [4, 1, 2, 3, 0][i % 5], x = 32 + q * sw + (i > 4 ? 24 : 0), b = roofY(ground, q) + fallY(s, now); // 左はしは、お客さんにかくれるので最後
      c.save(); grand(c, s, now, x, roofY(ground, q), W * 0.5, mid, clamp((mid - top - 82) / 42, 1, 3.4)); squish(c, s, now, x, b);
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(x - 7, b - 16); c.quadraticCurveTo(x - 12 + Math.sin(now * 3 + i) * 4, b - 30, x, b - 36); c.quadraticCurveTo(x + 9, b - 26, x + 7, b - 16); c.fill();
      c.fillStyle = '#7cc7d8'; rr(c, x - 20, b - 17, 40, 17, 2); c.fill();
      text(c, 'はなかみ', x, b - 8, 8, '#fff');
      c.restore();
    });

    // 祭り
    slot('fes', 4).forEach((s, i) => {
      const y0 = ground - (84 + i * 22) * ts + fallY(s, now);
      c.strokeStyle = '#513'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-10, y0); c.quadraticCurveTo(W / 2, y0 + 34, W + 10, y0); c.stroke();
      for (let k = 0; k < 7; k++) {
        const u = (k + 0.5) / 7, x = u * W, y = y0 + 68 * u * (1 - u) + 11;
        c.fillStyle = k % 2 ? '#fff4dd' : '#ec4534'; c.beginPath(); c.ellipse(x, y, 8, 10 + Math.sin(now * 8 + k) * 0.8, 0, 0, PI * 2); c.fill();
        text(c, '祭', x, y, 9, k % 2 ? '#d6202a' : '#fff');
      }
      const k = grandK(s, now);
      if (k > 0.03) { const r = clamp((mid - top - 82) / 2 - 14, 20, 84), ly = (top + 84 + mid) / 2 + fallY(s, now); bigLantern(c, W / 2, y0 + 28 + (ly - y0 - 28) * k, 10 + (r - 10) * k, now); }
    });

    // 台風
    slot('wind', 3).forEach((s, i) => {
      const a = clamp((now - s.born) / 0.5, 0, 1), x = W / 2 + Math.sin(now * (0.5 + i * 0.17) + i * 2) * W * 0.4;
      c.save(); grand(c, s, now, x, ground, W * 0.5, ground, clamp(room / (128 * ts), 1, 1.8));
      c.strokeStyle = 'rgba(70,140,95,' + 0.75 * a + ')'; c.lineWidth = 4; c.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        const w = (10 + k * 7) * ts * a, y = ground - 50 * ts - k * 12 * ts;
        c.beginPath(); c.ellipse(x + Math.sin(now * 5 + k) * 5, y, w, 5, 0, now * 9 + k, now * 9 + k + 4.6); c.stroke();
      }
      c.fillStyle = '#fff'; // 飛ばされる洗濯物
      c.save(); c.translate(x + Math.cos(now * 3 + i) * 52, ground - 100 * ts + Math.sin(now * 3 + i) * 15); c.rotate(now * 4);
      c.fillRect(-7, -7, 14, 15); c.fillRect(-12, -7, 24, 6); c.restore();
      c.restore();
    });

    // 海の手前がわ：店が水につかって見える
    if (seas.length) {
      const fl = front, wave = x => ground - fl + Math.sin(x * 0.05 + now * 2.4) * 3.5;
      c.fillStyle = 'rgba(28,112,208,.44)'; // 看板・品物・お客さんが、水の中でもはっきり見える濃さ
      c.beginPath(); c.moveTo(-20, ground);
      for (let x = -20; x <= W + 20; x += 10) c.lineTo(x, wave(x));
      c.lineTo(W + 20, ground); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath();
      for (let x = -20; x <= W + 20; x += 10) c.lineTo(x, wave(x));
      c.stroke();
      if (fl > 30) for (let i = 0; i < Math.min(4, 1 + seas.length); i++) { // 店の前を泳ぐ魚
        const x = (i * 127 + now * (20 + i * 8)) % (W + 50) - 25, y = ground - fl * (0.25 + (i % 3) * 0.17) + Math.sin(now * 2 + i) * 3;
        c.fillStyle = ['#ffb13d', '#ff7f9f', '#ffe98f', '#9dffb8'][i];
        c.beginPath(); c.ellipse(x, y, 9, 5.5, 0, 0, PI * 2); c.fill();
        c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 14, y - 5); c.lineTo(x - 14, y + 5); c.fill();
        c.fillStyle = '#231815'; circle(c, x + 4, y - 1, 1.5); c.fill();
      }
    }

    // 化学反応
    for (const r of reacts || []) {
      const f = REACT_ART[r.key];
      if (!f) continue;
      const t = clamp((now - r.born) / 0.45, 0, 1), a = t < 1 ? Math.max(0.01, 1 - Math.pow(1 - t, 2) + Math.sin(t * PI) * 0.35) : 1;
      c.save();
      f(c, { now, t: Math.max(0, now - r.born), top, g: ground, W, ts, a, sea: ground - Math.max(lv, 58 * ts), roof: i => ground - SIGNS[i][2] * ts - 11 });
      c.restore();
    }

    // 山が落ちてくる間：地面のかげがひろがって、店ものみこまれる
    for (const m of list) {
      const q = m.show && m.type === 'gold' ? (now - m.born) / 1.1 : 9;
      if (q < 0 || q >= 1) continue;
      c.save(); c.beginPath(); c.rect(-20, top - 20, W + 40, ground - top + 20); c.clip();
      c.fillStyle = 'rgba(15,8,35,' + 0.5 * q + ')'; c.beginPath(); c.ellipse(W / 2, ground, W * (0.15 + 0.75 * q), 110 * ts * (0.25 + 0.75 * q), 0, 0, PI * 2); c.fill();
      c.restore();
    }

    // 夜が届いた瞬間：上から夜の幕がおりて、いちど真っ暗になり、星空にかわる
    for (const n of nights) {
      const t = now - n.born;
      if (!n.show || t < 0 || t > 1.2) continue;
      const y = top - 20 + (ground - top + 40) * Math.pow(clamp(t / 0.5, 0, 1), 2);
      c.globalAlpha = clamp((1.2 - t) / 0.5, 0, 1);
      c.fillStyle = '#150f45'; c.beginPath(); c.moveTo(-20, top - 20); c.lineTo(-20, y);
      for (let i = 0; i < 6; i++) { const a = -20 + (W + 40) * i / 6, b = -20 + (W + 40) * (i + 1) / 6; c.quadraticCurveTo((a + b) / 2, y + 26, b, y); }
      c.lineTo(W + 20, top - 20); c.closePath(); c.fill();
      if (t > 0.45) eyes(c, W / 2, (top + 60 + mid) / 2, 24, t > 0.62 && t < 0.72 ? 3 : 15, Math.sin(t * 9), 0.2);
      c.globalAlpha = 1;
    }
  }

  // 一等を知らせるアドバルーン。lean は風でのかたむき
  function balloon(c, x, y, footY, s, label, now, lean, hot, wide) {
    const sway = Math.sin(now * 0.9) * 5 + lean * 34, bx = x + sway, by = y + Math.sin(now * 1.3) * 3;
    const ch = Array.from(label), bh = ch.length * 20 + 10;
    c.save();
    c.strokeStyle = 'rgba(70,40,40,.55)'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(bx, by + 24 * s); c.quadraticCurveTo(bx, (by + footY) / 2 + 20, x, footY); c.stroke();
    c.translate(bx, by); c.rotate(lean * 0.35); c.scale(s, s);
    for (let i = 0; i < 2; i++) { // 赤白の玉
      c.fillStyle = i ? '#fff' : '#ec4534';
      if (!i) { circle(c, 0, 0, 24); c.fill(); } else { c.beginPath(); c.ellipse(0, 0, 9, 24, 0, 0, PI * 2); c.fill(); }
    }
    c.strokeStyle = '#a81d12'; c.lineWidth = 1.5; circle(c, 0, 0, 24); c.stroke();
    eyes(c, 0, -3, 8, 4.4, Math.sin(now * 0.7), 0.5);
    c.rotate(Math.sin(now * (hot ? 9 : 1.7)) * (hot ? 0.09 : 0.04) * (wide ? 0.5 : 1) + lean * (wide ? 0 : 0.3));
    c.fillStyle = hot ? '#ffe14a' : '#fff'; c.strokeStyle = '#d6202a'; c.lineWidth = 2.5;
    if (wide) { // 横向きの札。s で縮んだ分をもどして、字は15px以上にする
      c.scale(1 / s, 1 / s);
      const w = ch.length * 15.5 + 14, t = 27 * s;
      c.fillRect(-w / 2, t, w, 25); c.strokeRect(-w / 2, t, w, 25);
      text(c, label, 0, t + 13.5, 15.5, '#d6202a', { maxW: w - 8 });
    } else {
      c.fillRect(-14, 30, 28, bh); c.strokeRect(-14, 30, 28, bh);
      ch.forEach((q, i) => text(c, q, 0, 46 + i * 20, 18, i < 2 ? '#d6202a' : '#3a1d17'));
    }
    c.restore();
  }

  // ---------- 町の旗 ----------
  // 届いた景品で決まる。1位がまんなかの印、2位が地の色、3位がもよう
  function flag(c, x, y, w, h, cn, now) {
    const ks = Object.keys(cn).filter(k => PRIZES[k]).sort((a, b) => cn[b] - cn[a]);
    if (!ks.length) return;
    const p = PRIZES[ks[0]], wv = u => Math.sin(now * 5 - u * 5) * h * 0.1 * u;
    const cloth = () => {
      c.beginPath(); c.moveTo(0, 0);
      for (let i = 1; i <= 8; i++) c.lineTo(w * i / 8, wv(i / 8));
      for (let i = 8; i >= 0; i--) c.lineTo(w * i / 8, h + wv(i / 8));
      c.closePath();
    };
    c.save(); c.translate(x, y);
    c.save(); cloth(); c.clip();
    c.fillStyle = ks[1] ? PRIZES[ks[1]].col : '#fff'; c.fillRect(-2, -h, w + 4, h * 3);
    if (ks[2]) {
      c.fillStyle = PRIZES[ks[2]].col;
      const m = ks[2].length % 3;
      if (m === 0) { c.fillRect(-2, -h, w + 4, h * 1.2); c.fillRect(-2, h * 0.8, w + 4, h); } // 上下の帯
      else if (m === 1) { c.beginPath(); c.moveTo(0, h * 1.2); c.lineTo(w, -h * 0.2); c.lineTo(w, h * 1.3); c.lineTo(0, h * 1.3); c.fill(); } // ななめ
      else { c.beginPath(); c.moveTo(0, -h * 0.1); c.lineTo(w * 0.5, h / 2); c.lineTo(0, h * 1.1); c.fill(); } // 三角
    }
    const my = h / 2 + wv(0.5), r = h * 0.37;
    c.fillStyle = p.col; c.strokeStyle = '#fff'; c.lineWidth = h * 0.07; circle(c, w / 2, my, r); c.fill(); c.stroke();
    text(c, p.k, w / 2, my + h * 0.02, r * 1.35, p.ink);
    c.restore();
    cloth(); c.strokeStyle = 'rgba(60,30,30,.75)'; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    c.restore();
  }

  // ---------- お客さん ----------
  // 異変によるお客さんの姿勢（月で浮く・台風でかたむく）
  function pose(fx, now) {
    const on = k => !!fx && fx.indexOf(k) >= 0;
    return { lift: on('moon') ? 9 + Math.sin(now * 2) * 5 : 0, lean: on('wind') ? -Math.sin(now * 0.95) * 0.13 + Math.sin(now * 13) * 0.015 : 0 };
  }
  // お客さんは、いまの異変に合わせた格好で来る
  const HATS = {
    cat(c, hw, t) { // ねこ耳
      for (const s of [-1, 1]) {
        c.fillStyle = '#9a6240'; c.beginPath(); c.moveTo(s * hw * 0.15, t + 4); c.lineTo(s * hw * 0.8, t - 15); c.lineTo(s * hw, t + 8); c.closePath(); c.fill();
        c.fillStyle = '#ffb0b0'; c.beginPath(); c.moveTo(s * hw * 0.42, t + 1); c.lineTo(s * hw * 0.75, t - 8); c.lineTo(s * hw * 0.84, t + 3); c.closePath(); c.fill();
      }
    },
    night(c, hw, t, now) { // ねぼうし
      c.fillStyle = '#6d4dcb'; c.beginPath(); c.moveTo(-hw, t + 6); c.quadraticCurveTo(-hw * 0.4, t - 20, hw * 0.5, t - 15); c.quadraticCurveTo(hw + 8, t - 12, hw + 11, t + 4); c.quadraticCurveTo(hw, t - 4, hw, t + 6); c.closePath(); c.fill();
      c.fillStyle = '#fff'; rr(c, -hw - 2, t + 2, hw * 2 + 4, 7, 3.5); c.fill();
      c.fillStyle = '#ffe14a'; circle(c, hw + 11, t + 7 + Math.sin(now * 4) * 1.5, 5); c.fill();
    },
    spring(c, hw, t) { // 頭に花がさく
      c.fillStyle = '#ff7fb5'; for (let i = 0; i < 5; i++) { circle(c, hw * 0.4 + Math.cos(i * 1.257) * 6, t - 2 + Math.sin(i * 1.257) * 6, 5); c.fill(); }
      c.fillStyle = '#ffe14a'; circle(c, hw * 0.4, t - 2, 4); c.fill();
    },
    hole(c, hw, t) { // ヘルメット
      c.fillStyle = '#ffd21e'; c.beginPath(); c.arc(0, t + 7, hw + 1, PI, 0); c.closePath(); c.fill();
      c.fillStyle = '#d99a00'; rr(c, -hw - 4, t + 5, hw * 2 + 8, 4, 2); c.fill();
      c.fillStyle = '#fff'; circle(c, 0, t - 3, 5); c.fill(); c.strokeStyle = '#8a7a50'; c.lineWidth = 1.5; c.stroke();
    }
  };
  function outfit(c, kind, fx, now, ey) {
    const on = k => fx.indexOf(k) >= 0, hw = kind === 5 ? 12 : kind === 10 ? 15 : kind === 11 ? 25 : 18;
    if (on('fes')) { // はちまき
      c.fillStyle = '#fff'; c.fillRect(-hw, ey - 14, hw * 2, 6);
      c.fillStyle = '#2f86e8'; for (const q of [-0.6, 0, 0.6]) { circle(c, hw * q, ey - 11, 1.8); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(hw - 2, ey - 11); c.lineTo(hw + 9, ey - 19); c.lineTo(hw + 11, ey - 11); c.lineTo(hw + 9, ey - 4); c.closePath(); c.fill();
    }
    if (on('win')) { // マフラー
      c.fillStyle = '#2f5fb8'; rr(c, hw - 11, ey + 18, 9, 21, 3); c.fill();
      c.fillStyle = '#4a86e0'; rr(c, -hw - 2, ey + 15, hw * 2 + 4, 8, 4); c.fill();
    }
    if (on('sea')) { // うきわ
      const rx = hw + 10;
      c.strokeStyle = '#ec4534'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, -19, rx, 8, 0, 0, PI * 2); c.stroke();
      c.strokeStyle = '#fff'; c.setLineDash([10, 13]); c.beginPath(); c.ellipse(0, -19, rx, 8, 0, 0, PI * 2); c.stroke(); c.setLineDash([]);
    }
    for (let i = fx.length - 1; i >= 0; i--) if (HATS[fx[i]]) { // かぶりものは、いちばん新しい異変の1つだけ
      HATS[fx[i]](c, hw, [-72, -72, -74, -70, -70, -92, -79, -70, -77, -73, -89, -76][kind], now); break;
    }
  }
  function customer(c, x, y, kind, mood, now, fx, lk) { // lk:見ている向き [横, たて]。待っている間だけ使う
    const ps = pose(fx, now);
    c.save();
    const hop = mood === 'happy' ? Math.abs(Math.sin(now * 11)) * 12 : Math.sin(now * 3) * 1.5;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, 24, 5, 0, 0, PI * 2); c.fill();
    c.translate(x + (fx && fx.indexOf('win') >= 0 ? Math.sin(now * 45) * 0.8 : 0), y - Math.max(0, hop) - ps.lift); // 冬はふるえる
    if (ps.lean) c.rotate(ps.lean);
    const body = ['#8e6bb0', '#39506e', '#f2a63c', '#c99055', '#93a5b1', '#9b9c96', '#ffffff', '#7fd08d'][kind];
    const skin = ['#ffdcb8', '#ffdcb8', '#ffdcb8', '#dca66b', '#c3d0d8', '#b6b7b0', '#ffffff', '#a9ecb2'][kind];
    if (kind === 5) { // 電柱さん
      c.fillStyle = body; rr(c, -11, -92, 22, 92, 4); c.fill();
      c.fillStyle = '#6a6b66'; c.fillRect(-27, -84, 54, 5); c.fillRect(-20, -74, 40, 4);
      c.fillStyle = '#f4d433'; c.fillRect(-11, -20, 22, 6); c.fillStyle = '#222'; c.fillRect(-11, -14, 22, 5);
    } else if (kind === 6) { // 雪だるま
      c.fillStyle = '#fff'; c.strokeStyle = '#b8cbdc'; c.lineWidth = 2;
      circle(c, 0, -20, 21); c.fill(); c.stroke(); circle(c, 0, -52, 18); c.fill(); c.stroke();
      c.fillStyle = '#d6202a'; rr(c, -17, -40, 34, 7, 3); c.fill();
      c.fillStyle = '#4b7'; c.fillRect(-10, -80, 20, 12); c.fillRect(-16, -69, 32, 4);
    } else if (kind === 8) { // サボテン
      c.strokeStyle = '#3f9a58'; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-14, -30); c.lineTo(-27, -30); c.lineTo(-27, -46); c.moveTo(14, -24); c.lineTo(27, -24); c.lineTo(27, -38); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = '#4fb069'; rr(c, -18, -74, 36, 66, 18); c.fill();
      c.strokeStyle = '#dff5d6'; c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i < 7; i++) { const px = [-12, 0, 12, -9, 10, -3, 7][i], py = [-36, -32, -37, -24, -25, -18, -68][i]; c.moveTo(px - 2, py - 3); c.lineTo(px + 2, py + 3); c.moveTo(px + 2, py - 3); c.lineTo(px - 2, py + 3); } c.stroke();
      c.fillStyle = '#ff7aa8'; for (let i = 0; i < 5; i++) { circle(c, Math.cos(i * 1.257) * 5, -77 + Math.sin(i * 1.257) * 5, 4); c.fill(); }
      c.fillStyle = '#b5623a'; c.beginPath(); c.moveTo(-22, -14); c.lineTo(22, -14); c.lineTo(16, 0); c.lineTo(-16, 0); c.fill();
    } else if (kind === 9) { // おばけ
      c.fillStyle = 'rgba(232,228,255,.93)'; c.strokeStyle = '#a79fd6'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, -52, 21, PI, 0); c.lineTo(21, -8);
      for (let i = 0; i < 3; i++) c.quadraticCurveTo(21 - i * 14 - 7, -8 + (i % 2 ? -9 : 9) + Math.sin(now * 5 + i) * 3, 21 - (i + 1) * 14, -8);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffb9cf'; circle(c, -13, -46, 3.5); c.fill(); circle(c, 13, -46, 3.5); c.fill();
    } else if (kind === 10) { // きのこ
      c.fillStyle = '#fff1d8'; rr(c, -14, -56, 28, 56, 12); c.fill();
      c.fillStyle = '#d9553f'; c.beginPath(); c.moveTo(-31, -52); c.quadraticCurveTo(-28, -90, 0, -90); c.quadraticCurveTo(28, -90, 31, -52); c.quadraticCurveTo(0, -62, -31, -52); c.fill();
      c.fillStyle = '#fff1d8'; circle(c, -13, -71, 5); c.fill(); circle(c, 5, -79, 4); c.fill(); circle(c, 17, -67, 5); c.fill();
    } else if (kind === 11) { // 洗濯機
      c.fillStyle = '#eef3f6'; c.strokeStyle = '#9fb2bd'; c.lineWidth = 2; rr(c, -25, -76, 50, 73, 6); c.fill(); c.stroke();
      c.fillStyle = '#5c86b8'; c.fillRect(-20, -71, 24, 8); c.fillStyle = '#ec4534'; circle(c, 13, -67, 4); c.fill();
      c.fillStyle = '#7cc7d8'; circle(c, 0, -36, 20); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -36, 15, now * 4, now * 4 + 2); c.stroke(); c.beginPath(); c.arc(0, -36, 15, now * 4 + PI, now * 4 + PI + 2); c.stroke();
    } else {
      c.fillStyle = body; rr(c, -19, -38, 38, 38, 12); c.fill();
      c.fillStyle = skin; rr(c, -18, -70, 36, 36, kind === 4 ? 5 : 17); c.fill();
      if (kind === 0) { c.fillStyle = '#d9d9df'; circle(c, 0, -76, 9); c.fill(); rr(c, -18, -71, 36, 10, 8); c.fill(); }
      if (kind === 1) { c.fillStyle = '#2b2320'; rr(c, -18, -72, 36, 11, 6); c.fill(); c.fillStyle = '#d6202a'; c.beginPath(); c.moveTo(0, -36); c.lineTo(5, -18); c.lineTo(0, -11); c.lineTo(-5, -18); c.fill(); }
      if (kind === 2) { c.fillStyle = '#2f86e8'; rr(c, -18, -74, 36, 13, 8); c.fill(); c.fillRect(2, -65, 24, 4); }
      if (kind === 3) { c.fillStyle = '#8a5a32'; rr(c, -25, -70, 11, 26, 6); c.fill(); rr(c, 14, -70, 11, 26, 6); c.fill(); c.fillStyle = '#222'; circle(c, 0, -48, 3.5); c.fill(); }
      if (kind === 4) { c.strokeStyle = '#62737d'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -70); c.lineTo(0, -82); c.stroke(); c.fillStyle = '#ec4534'; circle(c, 0, -84, 4.5); c.fill(); }
      if (kind === 7) { c.strokeStyle = '#5fb56d'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 8, -67); c.lineTo(s * 15, -82); c.stroke(); c.fillStyle = '#ffe98f'; circle(c, s * 15, -84, 4); c.fill(); } }
    }
    const ey = kind === 5 ? -60 : kind === 10 ? -42 : kind === 11 ? -40 : -55;
    if (mood === 'wait' && (now + kind * 0.7) % 3.3 < 0.13) blink(c, 0, ey, 6.5, 3.8);
    else if (lk && mood === 'wait') eyes(c, 0, ey, 6.5, 4.4, lk[0], lk[1]);
    else eyes(c, 0, ey, 6.5, mood === 'sad' ? 5 : 4.2, 0.9, mood === 'wait' ? 0.6 : -0.2);
    c.strokeStyle = '#7b2f22'; c.lineWidth = 2.2; c.beginPath();
    if (mood === 'happy') { c.fillStyle = '#b3352a'; c.arc(0, ey + 9, 5.5, 0, PI); c.closePath(); c.fill(); }
    else if (mood === 'sad') { c.moveTo(-5, ey + 12); c.lineTo(-1, ey + 10); c.lineTo(2, ey + 13); c.lineTo(6, ey + 11); c.stroke(); }
    else { c.arc(0, ey + 8, 3.5, 0.2, PI - 0.2); c.stroke(); }
    if (fx && fx.length) outfit(c, kind, fx, now, ey);
    c.restore();
  }

  // ---------- 店長 ----------
  // mood: idle / cheer（鐘をふる）/ sad / cry（大放出）/ busy（閉店まぎわ）/ show（お手本）
  function tencho(c, x, y, s, mood, now, lk) {
    const cheer = mood === 'cheer', cry = mood === 'cry', busy = mood === 'busy', sad = mood === 'sad';
    const hop = cheer ? Math.abs(Math.sin(now * 12)) * 8 : cry ? Math.abs(Math.sin(now * 16)) * 4 : 0;
    const la = mood === 'show' ? [-31, -40 + Math.sin(now * 8) * 5] : cry ? [-21, -62] : busy ? [-25, -26 + Math.sin(now * 14) * 9] : [-22, -13];
    const ra = cheer ? [21, -60] : cry ? [21, -62] : busy ? [25, -26 - Math.sin(now * 14) * 9] : [22, -14];
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 0, 21, 4.5, 0, 0, PI * 2); c.fill();
    c.translate(busy ? Math.sin(now * 9) * 2 : 0, -hop);
    c.fillStyle = '#2b3550'; c.fillRect(-11, -9, 9, 9); c.fillRect(2, -9, 9, 9);
    c.lineCap = 'round'; // うで
    for (const a of [la, ra]) {
      c.strokeStyle = '#e09a1c'; c.lineWidth = 8; c.beginPath(); c.moveTo(a[0] < 0 ? -13 : 13, -30); c.lineTo(a[0], a[1]); c.stroke();
      c.fillStyle = '#ffdcb8'; circle(c, a[0], a[1], 5); c.fill();
    }
    c.lineCap = 'butt';
    c.save(); c.translate(ra[0], ra[1]); c.rotate(cheer ? Math.sin(now * 24) * 0.6 : 0.1); // 鐘
    c.fillStyle = '#7a4a26'; c.fillRect(-2, -3, 4, 9);
    c.fillStyle = '#ffd94a'; c.strokeStyle = '#a87400'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-4, 6); c.lineTo(4, 6); c.lineTo(9, 18); c.lineTo(-9, 18); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.fillStyle = '#ffc53d'; rr(c, -17, -37, 34, 31, 9); c.fill(); // はっぴ
    c.fillStyle = '#d6202a'; c.fillRect(-17, -13, 34, 5);
    c.fillStyle = '#fff'; rr(c, -9, -31, 18, 16, 3); c.fill(); text(c, '店', 0, -22.5, 13, '#d6202a');
    c.fillStyle = '#ffdcb8'; circle(c, 0, -52, 17); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-16.5, -64, 33, 6); // はちまき
    c.fillStyle = '#d6202a'; circle(c, 0, -61, 2.6); c.fill();
    if (lk && (mood === 'idle' || busy)) eyes(c, 0, -52, 6, busy ? 4.8 : 4.2, lk[0], lk[1]);
    else eyes(c, 0, -52, 6, cry || busy ? 4.8 : 4, mood === 'show' ? -0.9 : -0.5, sad ? 0.9 : mood === 'idle' ? -0.2 : 0);
    c.strokeStyle = '#5a3a2a'; c.lineWidth = 4; c.lineCap = 'round'; // ひげ
    c.beginPath(); c.moveTo(-8, -43 + (sad || cry ? 2 : 0)); c.quadraticCurveTo(-4, -47, 0, -44.5); c.quadraticCurveTo(4, -47, 8, -43 + (sad || cry ? 2 : 0)); c.stroke(); c.lineCap = 'butt';
    if (cheer || cry) { c.fillStyle = '#b3352a'; c.beginPath(); c.ellipse(0, -39.5, 4, 2.8, 0, 0, PI * 2); c.fill(); }
    if (cry || busy || sad) { // なみだと汗
      c.fillStyle = '#7fd0ff';
      for (const q of cry ? [-1, 1] : [1]) for (let i = 0; i < 2; i++) {
        const t = (now * (cry ? 2.2 : 1.2) + i * 0.5) % 1;
        c.beginPath(); c.ellipse(q * (12 + (cry ? t * 12 : 3)), -52 + t * (cry ? 22 : 14) - (cry ? Math.sin(t * PI) * 9 : 6), 2.4, 3.6, 0, 0, PI * 2); c.fill();
      }
    }
    c.restore();
  }

  // ---------- 玉 ----------
  // 玉の地の絵は、1度だけかいて使いまわす（軽くするため）。目だけ毎回かく
  const SPR = 48, sprites = {};
  function sprite(type) {
    if (sprites[type]) return sprites[type];
    const p = PRIZES[type], s = document.createElement('canvas'), r = SPR;
    s.width = s.height = (r + 4) * 2;
    const c = s.getContext('2d');
    c.translate(r + 4, r + 4);
    const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, p.col); g.addColorStop(0.82, p.col); g.addColorStop(1, p.dark);
    c.fillStyle = g; circle(c, 0, 0, r); c.fill();
    c.strokeStyle = p.dark; c.lineWidth = 3.2; c.stroke();
    text(c, p.k, 0, r * 0.36, r * 0.98, p.ink);
    return (sprites[type] = s);
  }
  function ball(c, x, y, r, type, o) {
    o = o || {};
    c.save(); c.translate(x, y);
    if (o.sq > 0.01) { c.rotate(o.sa); c.scale(1 - o.sq, 1 + o.sq * 0.6); c.rotate(-o.sa); } // ぶつかった向きに、むにっとつぶれる
    if (o.tilt) c.rotate(o.tilt);
    const q0 = (SPR + 4) * r / SPR;
    c.drawImage(sprite(type), -q0, -q0, q0 * 2, q0 * 2);
    if (o.stun) {
      c.strokeStyle = '#231815'; c.lineWidth = 1.8;
      for (const s of [-1, 1]) { const q = s * r * 0.33, e = -r * 0.44; c.beginPath(); c.moveTo(q - 3, e - 3); c.lineTo(q + 3, e + 3); c.moveTo(q + 3, e - 3); c.lineTo(q - 3, e + 3); c.stroke(); }
    } else if (o.whirl) { // 目がまわっている。白目の中を、うずがまわる
      for (const s of [-1, 1]) {
        const ex = s * r * 0.34, ey = -r * 0.44, q = r * 0.29;
        c.fillStyle = '#fff'; circle(c, ex, ey, q); c.fill();
        c.strokeStyle = '#231815'; c.lineWidth = Math.max(1, r * 0.075); c.beginPath();
        for (let i = 0; i <= 11; i++) { const a = o.whirl * s + i * 0.95, d = q * 0.85 * i / 11; if (i) c.lineTo(ex + Math.cos(a) * d, ey + Math.sin(a) * d); else c.moveTo(ex, ey); }
        c.stroke();
      }
    } else if (o.blink && !o.scared) blink(c, 0, -r * 0.44, r * 0.33, r * 0.17);
    else eyes(c, 0, -r * 0.44, r * 0.33, r * (o.scared ? 0.25 : 0.19), o.lx, o.ly);
    c.restore();
  }

  return { rr, circle, text, textW, flag, pose, eyes, town, customer, tencho, ball, clamp, roofY, scaleOf, balloon, spot, SPOT_T, seaRise, SEA_FRONT };
})();
