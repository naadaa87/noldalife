// 외국어(영어·중국어 간체·일본어) 글. 게임 설명은 한국어 규칙을 각 언어로 옮긴 것.
// 게임 한 개 = [이름, 한국어 발음, 한 줄 소개, [진행 순서], 팁]
export const GAMES_I18N = {
  369: {
    en: ['369 (Sam-yuk-gu)', '삼육구 · sam-yuk-gu', 'Count up in turn, but clap instead of saying any number with 3, 6 or 9.', ['Everyone chants “sam-yuk-gu, sam-yuk-gu!” to set the beat.', 'Take turns counting from 1. On numbers with a 3, 6 or 9, clap instead of speaking — clap twice for 33 or 36.', 'Whoever says the number, misses the beat or claps wrong loses the round.'], 'Speed up the beat after 20 and it falls apart fast.'],
    zh: ['369游戏', '삼육구 · sam-yuk-gu', '轮流报数，遇到含3、6、9的数字就拍手代替。', ['大家一起喊“三六九、三六九”定好节奏。', '从1开始轮流报数，数字里有3、6、9时不说出来，改成拍手；33、36要拍两下。', '说错、拍错或跟不上节奏的人输。'], '过了20以后加快节奏，很快就会有人出错。'],
    ja: ['369ゲーム（サムユック）', '삼육구 · サムユック', '順番に数を数え、3・6・9が入る数字では言わずに手を叩くゲーム。', ['全員で「サムユック、サムユック」と掛け声をかけてリズムを作ります。', '1から順番に数を言い、3・6・9が入る数字では代わりに手を叩きます。33なら2回。', '数字を言ってしまったり、リズムに遅れた人の負けです。'], '20を過ぎたらテンポを上げると一気に盛り上がります。'],
  },
  br31: {
    en: ['Baskin Robbins 31', '베스킨라빈스31 · be-ra', 'Count to 31 together, one to three numbers at a time. Whoever has to say 31 loses.', ['The first player says “1”, “1, 2” or “1, 2, 3”.', 'The next player continues with one to three more numbers.', 'The player forced to say 31 loses.'], 'There is a winning strategy — see who figures it out first.'],
    zh: ['数到31（31冰淇淋游戏）', '베스킨라빈스31 · be-ra', '大家轮流接着数，每次说1到3个数字，说到31的人输。', ['第一个人说“1”或“1、2”或“1、2、3”。', '下一个人接着说1到3个数字。', '不得不说出31的人输。'], '其实有必胜法，看看谁先发现。'],
    ja: ['サーティワン（31ゲーム）', '베스킨라빈스31 · ベラ', '1つから3つずつ順番に数を言い、31を言ってしまった人が負け。', ['最初の人が「1」「1、2」「1、2、3」のどれかを言います。', '次の人は続きの数を1〜3個言います。', '31を言わされた人の負けです。'], '実は必勝法があります。誰が先に気づくか楽しんでください。'],
  },
  bunny: {
    en: ['Bunny Bunny', '바니바니 · ba-ni ba-ni', 'A rhythm game of pointing and chanting — the people next to the chosen one must react too.', ['The starter says “bunny bunny” toward themselves, then points at someone and says “bunny bunny”.', 'The chosen person repeats it and passes it on.', 'At that moment, the two people beside the chosen one must shout “dang-geun dang-geun” (carrot carrot). Miss it and you lose.'], 'Make bunny ears with your hands — it is half the fun.'],
    zh: ['兔子兔子（Bunny Bunny）', '바니바니 · ba-ni ba-ni', '边喊边指人的节奏游戏，被指的人左右两边也要立刻反应。', ['发起人先对自己喊“兔子兔子”，再指向别人喊“兔子兔子”。', '被指的人照做并继续传下去。', '这时被指者左右两边的人要喊“胡萝卜胡萝卜”，慢了或喊错就输。'], '双手比兔耳朵会更好笑。'],
    ja: ['バニーバニー', '바니바니 · バニバニ', '指名と掛け声のリズムゲーム。指名された人の両隣も反応しなければなりません。', ['最初の人が自分に向けて「バニーバニー」、次に誰かを指して「バニーバニー」。', '指された人が同じように続けて次へ回します。', 'その瞬間、指された人の両隣は「タングンタングン（にんじん）」と叫びます。遅れたら負け。'], '手でうさぎの耳を作るとさらに盛り上がります。'],
  },
  strawberry: {
    en: ['Strawberry Game', '딸기 게임 · ttal-gi', 'Say “strawberry” one more time each turn, on the beat, up to eight and back down.', ['Everyone keeps a four-count beat: knees, clap, right thumb, left thumb.', 'On the thumb beats, the first player says “ttal-gi” once, the next twice, and so on.', 'After eight, count back down. Lose the beat or the count and you lose.'], 'Start slow; the beat matters more than speed.'],
    zh: ['草莓游戏', '딸기 게임 · ttal-gi', '跟着节拍说“草莓”，每人比前一个多说一次，到八次再往回减。', ['大家一起打四拍：拍膝、拍手、右拇指、左拇指。', '在拇指拍上，第一个人说一次“草莓”，下一个人说两次，依次增加。', '到八次后再一次次减少。节拍或次数错了就输。'], '先慢慢来，节奏比速度更重要。'],
    ja: ['いちごゲーム', '딸기 게임 · タルギ', 'リズムに合わせて「いちご」を1回ずつ増やして言い、8回で折り返すゲーム。', ['全員で4拍子をとります：ひざ、手拍子、右の親指、左の親指。', '親指の拍で、最初の人は「タルギ」を1回、次の人は2回と増やします。', '8回まで行ったら1回ずつ減らします。拍や回数を間違えたら負け。'], '最初はゆっくり。速さよりリズムが大事です。'],
  },
  apt: {
    en: ['APT. Game (Apartment)', '아파트 게임 · a-pa-teu', 'The Korean hand-stacking game that inspired the hit song “APT.” — whoever’s hand lands on the called floor loses.', ['Everyone stacks both hands in the middle while chanting.', 'The starter calls out a floor, like “12th floor!”.', 'Move the bottom hand to the top while counting 1, 2, 3… The owner of the hand on the called floor loses.'], 'Chant “a-pa-teu, a-pa-teu” together — you already know the tune.'],
    zh: ['公寓游戏（APT.）', '아파트 게임 · a-pa-teu', '启发了热门歌曲《APT.》的韩国叠手游戏，数到指定楼层时那只手的主人输。', ['大家边喊口号边把双手一层层叠在中间。', '发起人喊出楼层，比如“12楼！”。', '从最下面的手抽出放到最上面，边数1楼、2楼……数到指定楼层时，那只手的主人输。'], '一起唱“阿帕特、阿帕特”，旋律大家都会。'],
    ja: ['アパートゲーム（APT.）', '아파트 게임 · アパトゥ', 'ヒット曲「APT.」のもとになった韓国の手重ねゲーム。指定の階になった手の持ち主が負け。', ['掛け声に合わせて全員が両手を真ん中に重ねます。', '最初の人が「12階！」のように階数を言います。', '一番下の手を一番上に移しながら1階、2階と数え、指定の階の手の持ち主が負けです。'], '「アパトゥ、アパトゥ」と一緒に歌えばすぐ盛り上がります。'],
  },
  subway: {
    en: ['Subway Game', '지하철 게임 · ji-ha-cheol', 'Name stations on one subway line, one by one, on the beat.', ['The starter picks a line, like “Line 2!”.', 'Each player names a station on that line in turn, keeping the beat.', 'Repeating a station, naming a wrong one or missing the beat loses.'], 'Foreign friends can use their own city’s metro — any line works.'],
    zh: ['地铁游戏', '지하철 게임 · ji-ha-cheol', '跟着节拍轮流说出同一条地铁线上的站名。', ['发起人先定线路，比如“2号线！”。', '大家按节拍轮流说出这条线上的站名。', '重复、说错或跟不上节拍的人输。'], '外国朋友可以用自己城市的地铁线路。'],
    ja: ['地下鉄ゲーム', '지하철 게임 · チハチョル', 'リズムに合わせて、同じ路線の駅名を順番に言うゲーム。', ['最初の人が「2号線！」のように路線を決めます。', 'リズムに合わせて一人ずつその路線の駅名を言います。', '出た駅・ない駅を言ったり、リズムに遅れたら負けです。'], '自分の街の路線でやっても大丈夫です。'],
  },
  death: {
    en: ['The Game of Death', '더 게임 오브 데스 · deo ge-im o-beu de-seu', 'Everyone points at someone, a number is called, and fate jumps finger to finger.', ['Chant together, and at the end everyone points at any one person.', 'The starter calls out a number.', 'Starting from the starter, follow the fingers that many times. The last person reached loses.'], 'Point quickly — hesitation looks suspicious.'],
    zh: ['死亡游戏（The Game of Death）', '더 게임 오브 데스 · deo ge-im o-beu de-seu', '大家同时指向一个人，再按喊出的数字沿着手指传下去。', ['一起喊口号，喊完的瞬间每人指向任意一个人。', '发起人喊出一个数字。', '从发起人开始，顺着手指指向的人数过去，数到最后的人输。'], '要果断地指，犹豫反而更显眼。'],
    ja: ['ザ・ゲーム・オブ・デス', '더 게임 오브 데스 · ゲーム・オブ・デス', '全員が誰かを指さし、言われた数だけ指先をたどっていくゲーム。', ['掛け声の終わりに、全員がそれぞれ誰か一人を指さします。', '最初の人が数字を言います。', '最初の人から指さしの先をその数だけたどり、最後に当たった人の負けです。'], '迷わず指さすのがコツです。'],
  },
  zero: {
    en: ['Zero Game', '제로 게임 · je-ro', 'Guess how many thumbs will go up. Guess right and you drop a hand.', ['Everyone holds both fists in the middle.', 'On your turn, shout “zero” plus a number while everyone raises a thumb or not.', 'If the number of raised thumbs matches, you pull one hand out. The last player left loses.'], 'Watch faces, not thumbs.'],
    zh: ['零游戏（Zero）', '제로 게임 · je-ro', '猜会有几个拇指竖起来，猜中就收回一只手。', ['大家把两个拳头伸到中间。', '轮到的人喊“零”加一个数字，同时所有人决定竖或不竖拇指。', '竖起的拇指数正好对上，喊的人就收回一只手。最后剩下的人输。'], '别看拇指，看表情。'],
    ja: ['ゼロゲーム', '제로 게임 · ゼロ', '上がる親指の数を当てるゲーム。当たれば片手を抜けます。', ['全員が両手のこぶしを真ん中に出します。', '番の人が「ゼロ」と数字を叫ぶと同時に、全員が親指を上げるか決めます。', '上がった親指の数が当たれば片手を抜きます。最後まで残った人の負け。'], '親指より表情を見るのがコツです。'],
  },
  nunchi: {
    en: ['Nunchi Game', '눈치 게임 · nun-chi', 'Stand up and call the next number — but if two people call it at once, both lose.', ['Someone shouts “nunchi game, one!” and stands up.', 'Others read the room and call 2, 3, 4… one at a time.', 'Anyone who calls at the same time as someone else, or is left last, loses.'], '“Nunchi” means reading the room — the whole game is about timing.'],
    zh: ['看眼色游戏（Nunchi）', '눈치 게임 · nun-chi', '看准时机站起来喊下一个数字，和别人同时喊就输。', ['有人喊“看眼色游戏，1！”并站起来。', '其他人察言观色，一次一个地喊2、3、4……', '和别人同时喊出、或最后一个没喊的人输。'], '“눈치”就是察言观色，关键全在时机。'],
    ja: ['ヌンチゲーム（空気読み）', '눈치 게임 · ヌンチ', '空気を読んで次の数字を言うゲーム。誰かと同時に言ったら二人とも負け。', ['誰かが「ヌンチゲーム、1！」と言って立ち上がります。', '残りの人は空気を読んで2、3、4…と一人ずつ言います。', '同時に言ってしまった人、最後まで言えなかった人の負けです。'], '「ヌンチ」は空気を読む力のこと。タイミングがすべてです。'],
  },
  fold: {
    en: ['Fold a Finger', '다섯 손가락 접기 · son-ga-rak jeop-gi', 'A finger version of “never have I ever” — fold one for every “I have”.', ['Everyone starts with one open hand.', 'On your turn say “fold if you have …”, like “fold if you have missed your stop on the subway”.', 'Anyone it applies to folds a finger. Fold all five and you lose.'], 'Keep prompts light so everyone stays comfortable.'],
    zh: ['折手指游戏', '다섯 손가락 접기 · son-ga-rak jeop-gi', '手指版“我从来没有”，做过的事就折一根手指。', ['大家先张开一只手。', '轮到的人说“做过……的人折手指”，比如“坐地铁坐过站的人折！”。', '符合的人折一根手指，五根都折完就输。'], '题目轻松一点，大家才玩得开心。'],
    ja: ['指折りゲーム', '다섯 손가락 접기 · 指折り', '「やったことある人は指を折って」で進む、指で数えるゲーム。', ['全員が片手を開いて始めます。', '番の人が「〇〇したことある人、折って！」と言います。', '当てはまる人は指を1本折り、5本全部折ったら負けです。'], 'お題は軽めにすると全員が楽しめます。'],
  },
  king: {
    en: ['King Game', '왕 게임 · wang ge-im', 'Secretly draw numbers; the King gives orders to numbers, not names.', ['Pass the phone around so each person secretly sees their number — one person draws King.', 'The King reveals themself and orders numbers, like “3 and 5 swap seats”.', 'The chosen numbers do it, then everyone draws again.'], 'Agree on what orders are off-limits before you start.'],
    zh: ['国王游戏', '왕 게임 · wang ge-im', '每人偷偷抽号，抽到国王的人对号码下命令。', ['手机轮流传递，每人偷偷看自己的号码，其中一人抽到国王。', '国王亮明身份，对号码下命令，比如“3号和5号换座位”。', '被点到的号码执行命令，然后重新抽。'], '开始前先约好哪些命令不能下。'],
    ja: ['王様ゲーム', '왕 게임 · ワンゲーム', 'こっそり番号を引き、王様が番号に命令するゲーム。', ['スマホを回して各自こっそり番号を確認します。一人が王様になります。', '王様が名乗り出て「3番と5番が席を交換」のように番号に命令します。', '指名された番号が命令を実行し、また引き直します。'], '始める前にNGな命令を決めておきましょう。'],
  },
  'truth-or-mission': {
    en: ['Truth or Mission', '진실 or 미션 · jin-sil or mi-syeon', 'Korea’s take on truth or dare — answer honestly or do a quick mission.', ['On your turn, choose truth or mission.', 'Draw a card: answer the truth question honestly, or do the mission right there.', 'Don’t want to? Use a pass and move on.'], 'Give everyone two passes so no one feels cornered.'],
    zh: ['真心话或任务', '진실 or 미션 · jin-sil or mi-syeon', '韩国版真心话大冒险，老实回答或当场完成小任务。', ['轮到的人选择真心话或任务。', '抽一张卡：真心话就老实回答，任务就当场完成。', '不想做可以用跳过券，交给下一个人。'], '每人发两张跳过券，没人会觉得被逼。'],
    ja: ['真実かミッション', '진실 or 미션 · チンシル オア ミッション', '韓国版の真実か挑戦。正直に答えるか、その場でミッション。', ['番の人が真実かミッションを選びます。', 'カードを引いて、真実なら正直に答え、ミッションならその場でやります。', 'やりたくなければパス券を使って次の人へ。'], 'パス券を一人2枚ずつ決めておくと安心です。'],
  },
  never: {
    en: ['Hands Up If You Have', '해 본 사람 손 · hae bon sa-ram son', 'Read a card; everyone who has done it raises a hand — then one tells the story.', ['Read one card, like “I have missed my stop on the subway.”', 'Everyone who has done it raises a hand at the same time.', 'One of them tells the story in ten seconds.'], 'Great for first meetings — no one is singled out.'],
    zh: ['做过的人举手', '해 본 사람 손 · hae bon sa-ram son', '念一张卡，做过的人同时举手，再请其中一人讲故事。', ['念一张卡，比如“坐地铁坐过过站”。', '做过的人同时举手。', '举手的人里选一个，用十秒讲讲经过。'], '很适合第一次见面，不会有人被单独点名。'],
    ja: ['やったことある人、手を挙げて', '해 본 사람 손 · ヘボンサラム ソン', 'カードを読み、やったことがある人は一斉に手を挙げ、一人がエピソードを話すゲーム。', ['「地下鉄で降りる駅を乗り過ごしたことがある」のようにカードを1枚読みます。', 'やったことがある人は一斉に手を挙げます。', '手を挙げた中の一人が10秒でエピソードを話します。'], '初対面の場に最適。誰かが名指しされることがありません。'],
  },
  balance: {
    en: ['Balance Game', '밸런스게임 · bael-leon-seu', 'Two options, no middle ground. Everyone points at once and the minority explains.', ['Read one question with only two choices.', 'On “one, two, three”, everyone points to A or B at the same time.', 'The smaller side explains why they chose it.'], 'Works for any group size, from two people to a whole office.'],
    zh: ['二选一游戏（平衡游戏）', '밸런스게임 · bael-leon-seu', '只有两个选项没有中间，大家同时选，少数派来解释。', ['念一个只有两个选项的问题。', '喊“一、二、三”时大家同时指向A或B。', '人少的一方说明为什么这么选。'], '两个人到整个公司都能玩。'],
    ja: ['バランスゲーム', '밸런스게임 · バランスゲーム', '選択肢は2つだけ。全員同時に指さし、少数派が理由を話すゲーム。', ['選択肢が2つしかない質問を1つ読みます。', '「せーの」で全員が同時にAかBを指さします。', '少ないほうが選んだ理由を説明します。'], '2人から会社全体まで、人数を選びません。'],
  },
  liar: {
    en: ['Liar Game', '라이어 게임 · ra-i-eo', 'Everyone knows the secret word except the liar. Describe it without giving it away.', ['Pass the phone so everyone secretly sees the word — the liar sees “You are the liar.”', 'One by one, describe the word in a single sentence. Too obvious and the liar catches on.', 'Vote for the liar. If caught, the liar can still win by guessing the word.'], 'The word lists are in Korean, so pair with a Korean speaker or pick a simple topic.'],
    zh: ['说谎者游戏（Liar）', '라이어 게임 · ra-i-eo', '除了说谎者，大家都知道秘密词，用一句话描述又不能说得太明显。', ['手机轮流传递，每人偷偷看词；说谎者会看到“你是说谎者”。', '每人用一句话描述这个词，说得太直白说谎者就猜到了。', '投票找出说谎者；被抓的说谎者猜中词也能翻盘。'], '词库是韩语，最好有会韩语的朋友一起玩。'],
    ja: ['ライアーゲーム', '라이어 게임 · ライアー', '嘘つき以外は全員がお題を知っています。バレないように一言で説明するゲーム。', ['スマホを回して各自お題を確認します。嘘つきには「あなたはライアー」と表示されます。', '一人ずつお題を一文で説明します。わかりやすすぎると嘘つきに気づかれます。', '投票で嘘つきを当てます。見つかった嘘つきもお題を当てれば逆転です。'], 'お題は韓国語なので、韓国語がわかる人と一緒に遊ぶのがおすすめです。'],
  },
  mafia: {
    en: ['Mafia', '마피아 · ma-pi-a', 'The classic social deduction game, with the phone as your moderator.', ['Pass the phone so everyone secretly sees their role: mafia, police, doctor or citizen.', 'Night: everyone closes their eyes; the mafia picks a target, the doctor saves someone, the police investigates.', 'Day: discuss and vote someone out. Citizens win when all mafia are out; mafia win when they equal the citizens.'], 'Best with eight or more players.'],
    zh: ['杀人游戏（Mafia）', '마피아 · ma-pi-a', '经典的推理身份游戏，手机来当主持人。', ['手机轮流传递，每人偷偷看身份：黑手党、警察、医生或平民。', '夜晚：大家闭眼，黑手党选目标，医生救人，警察调查。', '白天：讨论后投票淘汰一人。黑手党全部出局平民胜，黑手党人数等于平民则黑手党胜。'], '八人以上最好玩。'],
    ja: ['マフィアゲーム', '마피아 · マフィア', 'スマホが司会をしてくれる定番の正体隠しゲーム。', ['スマホを回して各自こっそり役を確認します：マフィア、警察、医者、市民。', '夜：全員目を閉じ、マフィアは標的を、医者は守る人を、警察は調べる人を選びます。', '昼：話し合って投票で一人を追放。マフィア全員を追放すれば市民の勝ち、同数になればマフィアの勝ち。'], '8人以上がいちばん楽しめます。'],
  },
  yut: {
    en: ['Yutnori', '윷놀이 · yut-no-ri', 'Korea’s traditional family board game, played at every Lunar New Year and Chuseok.', ['Split into two teams and take turns throwing the yut sticks (the app throws for you).', 'Move your piece: do 1, gae 2, geol 3, yut 4, mo 5 spaces.', 'Yut, mo or capturing an opponent earns another throw. First team to bring all four pieces home wins.'], 'A perfect first Korean game for visiting families.'],
    zh: ['掷柶游戏（尤茨 Yutnori）', '윷놀이 · yut-no-ri', '韩国春节和中秋必玩的传统家庭棋盘游戏。', ['分成两队轮流掷柶（App代替掷）。', '按结果走棋：도1格、개2格、걸3格、윷4格、모5格。', '掷出윷或모、或吃掉对方棋子可以再掷一次。四枚棋子先走完的一队获胜。'], '最适合和韩国家庭一起玩的第一款游戏。'],
    ja: ['ユンノリ', '윷놀이 · ユンノリ', '旧正月や秋夕に家族で遊ぶ韓国の伝統すごろく。', ['2チームに分かれて交互にユッ（木の棒）を投げます（アプリが代わりに投げます）。', 'ト1マス、ケ2マス、コル3マス、ユッ4マス、モ5マス進みます。', 'ユッ・モが出たり相手の駒を取ったりするともう一回。4つの駒を先にゴールさせたチームの勝ち。'], '韓国の家族と遊ぶ最初のゲームにぴったりです。'],
  },
  'rps-king': {
    en: ['Rock-Paper-Scissors King', '가위바위보 왕 · ga-wi ba-wi bo', 'One leader against everyone — losers sit down until one champion is left.', ['Everyone stands with a hand up.', 'When the screen counts “gawi, bawi, bo!”, everyone throws at once.', 'Those who lose to the screen sit down. Repeat until one person remains.'], 'Works with three hundred people as easily as with ten.'],
    zh: ['石头剪刀布之王', '가위바위보 왕 · ga-wi ba-wi bo', '屏幕对全体出拳，输的人坐下，直到剩下一个冠军。', ['所有人站起来举起手。', '屏幕喊“石头、剪刀、布！”时大家一起出。', '输给屏幕的人坐下，重复到只剩一人。'], '十个人或三百个人都能玩。'],
    ja: ['じゃんけん王', '가위바위보 왕 · カウィバウィボ', '画面と全員でじゃんけん。負けた人は座り、最後の一人が王様。', ['全員立って手を挙げます。', '画面が「カウィ、バウィ、ボ！」と数えたら一斉に出します。', '画面に負けた人は座ります。一人になるまで続けます。'], '10人でも300人でも同じように遊べます。'],
  },
  ladder: {
    en: ['Ghost Leg (Ladder)', '사다리타기 · sa-da-ri ta-gi', 'Write names on top and results below — follow the ladder to see who gets what.', ['Write names at the top and results at the bottom (winner, loser, who pays).', 'Random rungs appear between the lines; each person follows their line down.', 'Always cross at a rung. Where you land is your result.'], 'The fairest way to decide who pays.'],
    zh: ['爬梯子（画鬼脚）', '사다리타기 · sa-da-ri ta-gi', '上面写名字、下面写结果，沿着梯子走看谁中签。', ['上面写名字，下面写结果（中奖、没中、值日）。', '竖线之间随机出现横线，每人沿自己的线往下走。', '遇到横线一定要拐过去，走到的格子就是结果。'], '决定谁请客最公平的方法。'],
    ja: ['あみだくじ', '사다리타기 · サダリタギ', '上に名前、下に結果を書いて、はしごをたどって決めるくじ。', ['上に名前、下に結果（当たり・はずれ・当番）を書きます。', '縦線の間にランダムな横線が引かれ、それぞれ自分の線をたどります。', '横線に来たら必ず曲がり、着いたマスが結果です。'], '誰がおごるかを決めるのにいちばん公平。'],
  },
  roulette: {
    en: ['Roulette Wheel', '룰렛 돌리기 · rul-let', 'Type in anything — names, menus, dares — and spin.', ['Fill the wheel with options: names, food, penalties, anything.', 'Tap spin; wherever the needle stops is the result.', 'Remove the result and spin again to decide an order.'], ''],
    zh: ['转盘', '룰렛 돌리기 · rul-let', '输入名字、菜单、惩罚，什么都可以，转一下就决定。', ['在转盘上填选项：名字、吃什么、惩罚都行。', '点“转”，指针停下的格子就是结果。', '去掉已选的再转，就能排出顺序。'], ''],
    ja: ['ルーレット', '룰렛 돌리기 · ルーレット', '名前、メニュー、罰ゲームなど何でも入れて回すだけ。', ['名前、食べ物、罰ゲームなど選択肢を入れます。', '回すを押して、針が止まったところが結果です。', '結果を外してもう一度回せば順番決めにも使えます。'], ''],
  },
  bottle: {
    en: ['Spin the Bottle', '병 돌리기 · byeong dol-li-gi', 'Put the phone in the middle and let the bottle choose.', ['Sit in a circle with the phone in the middle.', 'Swipe or tap spin to turn the bottle.', 'Whoever the bottle points at answers a question or takes a penalty.'], ''],
    zh: ['转瓶子', '병 돌리기 · byeong dol-li-gi', '把手机放在中间，让瓶子来选人。', ['围坐一圈，把手机放在中间。', '滑动或点“转”让瓶子转起来。', '瓶口指向的人回答问题或接受惩罚。'], ''],
    ja: ['瓶回し', '병 돌리기 · ビョントルリギ', 'スマホを真ん中に置いて、瓶に選んでもらうゲーム。', ['輪になって座り、スマホを真ん中に置きます。', '画面をスワイプするか回すを押します。', '瓶の口が指した人が質問に答えるか罰ゲームです。'], ''],
  },
  pick: {
    en: ['Draw Lots & Hot Potato Bomb', '제비뽑기·폭탄 돌리기', 'Flip a card to see if you are “it”, or pass the phone before the bomb goes off.', ['Draw lots: set the number of cards and winners, then each person flips one.', 'Bomb: press start and pass the phone around. No one knows when it will go off.', 'Whoever holds the phone when it explodes takes the penalty.'], ''],
    zh: ['抽签·传炸弹', '제비뽑기·폭탄 돌리기', '翻牌看谁中签，或在炸弹爆炸前把手机传出去。', ['抽签：设定总张数和中签数，每人翻一张。', '传炸弹：按开始后把手机传给旁边的人，没人知道什么时候爆。', '爆炸时手里拿着手机的人接受惩罚。'], ''],
    ja: ['くじ引き・爆弾回し', '제비뽑기·폭탄 돌리기', 'カードをめくって当たりを決めるか、爆発する前にスマホを回すゲーム。', ['くじ引き：枚数と当たり数を決め、一人ずつめくります。', '爆弾回し：スタートを押してスマホを隣へ回します。いつ爆発するかは誰にもわかりません。', '爆発した瞬間にスマホを持っていた人が罰ゲームです。'], ''],
  },
  reaction: {
    en: ['Reaction Time Test', '반응속도 테스트', 'Tap the moment the screen turns green. Your average of five tries is your score.', ['Wait while the screen is red.', 'Tap as soon as it turns green.', 'The average of five rounds is your record. Tap too early and that round restarts.'], ''],
    zh: ['反应速度测试', '반응속도 테스트', '屏幕变绿的瞬间点击，五次平均就是你的成绩。', ['屏幕是红色时等待。', '一变绿就马上点。', '五次的平均是你的纪录，提前点击该轮重来。'], ''],
    ja: ['反応速度テスト', '반응속도 테스트', '画面が緑になった瞬間にタップ。5回の平均が記録です。', ['画面が赤い間は待ちます。', '緑に変わったらすぐタップ。', '5回の平均が記録です。早押しはその回をやり直し。'], ''],
  },
  order25: {
    en: ['1 to 25', '1부터 25까지', 'Tap the numbers 1 to 25 in order as fast as you can.', ['Numbers 1–25 are shuffled on a 5×5 grid.', 'Tap them in order starting from 1.', 'Your time stops when you tap 25.'], ''],
    zh: ['1到25', '1부터 25까지', '尽快按顺序点击1到25。', ['5×5的格子里打乱了1到25。', '从1开始按顺序点。', '点到25时停止计时。'], ''],
    ja: ['1から25', '1부터 25까지', 'バラバラの1〜25を順番にできるだけ速くタップ。', ['5×5のマスに1〜25が並んでいます。', '1から順番にタップします。', '25を押した時点のタイムが記録です。'], ''],
  },
  memory: {
    en: ['Memory Card Match', '카드 짝 맞추기', 'Flip two cards at a time and find all eight pairs.', ['Sixteen cards lie face down.', 'Flip two: matching pairs stay open, others flip back.', 'Find all eight pairs; your time is the record.'], ''],
    zh: ['翻牌配对', '카드 짝 맞추기', '每次翻两张，找出全部八对。', ['十六张牌背面朝上。', '翻开两张，一样就保留，不一样就翻回去。', '找齐八对后的用时就是纪录。'], ''],
    ja: ['神経衰弱（カード合わせ）', '카드 짝 맞추기', '2枚ずつめくって8組のペアを全部見つけるゲーム。', ['16枚のカードが伏せてあります。', '2枚めくって同じなら開いたまま、違えば戻ります。', '8組そろえるまでの時間が記録です。'], ''],
  },
  timing10: {
    en: ['Stop at 10 Seconds', '10초 맞추기', 'The timer disappears after three seconds. Stop it exactly at ten.', ['Start the timer; the numbers hide after three seconds.', 'Count in your head and stop when you think it is ten.', 'Your score is how far you are from 10.000 seconds.'], ''],
    zh: ['掐准10秒', '10초 맞추기', '三秒后计时器会隐藏，凭感觉在正好十秒时停下。', ['开始计时，三秒后数字会被隐藏。', '在心里默数，觉得到十秒时停止。', '与10.000秒的差距就是成绩。'], ''],
    ja: ['10秒ぴったり', '10초 맞추기', '3秒で数字が消えるタイマーを、ちょうど10秒で止めるゲーム。', ['スタートすると3秒後に数字が隠れます。', '心の中で数えて10秒だと思ったら止めます。', '10.000秒との差が記録です。'], ''],
  },
  oddcolor: {
    en: ['Spot the Odd Color', '다른 색 찾기', 'Find the one tile with a slightly different color. It gets harder every level.', ['Tap the one tile whose color is different.', 'Each level adds tiles and makes the difference smaller.', 'Your record is how many levels you clear in 30 seconds. Wrong taps cost two seconds.'], ''],
    zh: ['找不同颜色', '다른 색 찾기', '找出颜色稍微不同的那一格，每一关都更难。', ['点颜色不同的那一格。', '每过一关格子变多，色差变小。', '三十秒内通过的关数是纪录，点错扣两秒。'], ''],
    ja: ['違う色さがし', '다른 색 찾기', '少しだけ色が違う1マスを探すゲーム。レベルが上がるほど難しく。', ['色が違う1マスをタップします。', 'レベルごとにマスが増え、色の差が小さくなります。', '30秒でクリアしたレベル数が記録。間違えると2秒減ります。'], ''],
  },
  // ── 2027.01 ──
  mukjjippa: {
    en: ['Muk-jji-ppa', '묵찌빠 · muk-jji-ppa', 'Rock-paper-scissors with an attacker: make your opponent throw the same hand as you and you win.', ['Play rock-paper-scissors once. The winner becomes the attacker. (Muk = rock, jji = scissors, ppa = paper.)', 'The attacker shouts “muk!”, “jji!” or “ppa!” while changing hands; the defender throws at the same beat.', 'Same hand: the attacker wins. Different hands: whoever wins that throw becomes the new attacker.'], 'As attacker, call the hand your opponent just threw — people often forget to change.'],
    zh: ['拳剪布进攻战（Muk-jji-ppa）', '묵찌빠 · muk-jji-ppa', '带进攻权的石头剪刀布：让对方出和你一样的手势就赢。', ['先猜一次拳，赢的人获得进攻权。（묵=石头，찌=剪刀，빠=布）', '进攻方边喊“묵！”“찌！”“빠！”边换手势，防守方同时出拳。', '两人手势相同，进攻方获胜；不同就按这一拳的胜负换进攻权。'], '进攻时喊对方刚出的手势，对方常常来不及换。'],
    ja: ['ムッチッパ', '묵찌빠 · ムッチッパ', '攻撃権つきのじゃんけん。相手に自分と同じ手を出させたら勝ち。', ['まず普通にじゃんけん。勝った人が攻撃側になります（ムク=グー、チ=チョキ、パ=パー）。', '攻撃側が「ムク！」「チ！」「パ！」と言いながら手を変え、守備側も同じ拍で手を出します。', '同じ手なら攻撃側の勝ち。違う手ならその勝ち負けで攻撃権が移ります。'], '攻撃のときは相手が今出した手を言うと、変え忘れて引っかかりやすいです。'],
  },
  '007bang': {
    en: ['007 Bang', '공공칠빵 · gong-gong-chil-ppang', 'Point and say “zero”, “zero”, “seven”, then “bang!” — and the people next to the target must react.', ['One player points at someone and says “gong” (zero). That person points at another and says “gong”, then the next says “chil” (seven).', 'The fourth player shoots someone with a finger gun: “ppang!” (bang).', 'The person shot stays still; the two people beside them raise both hands and shout “eu-ak!”. Anyone who slips loses.'], 'The most common mistake: the person who was shot reacts instead of their neighbours.'],
    zh: ['007砰', '공공칠빵 · gong-gong-chil-ppang', '依次指人喊“零”“零”“七”，第四个人“砰！”，被打中者两边的人要做反应。', ['第一个人指着某人喊“공（零）”，被指的人再指别人喊“공”，下一个喊“칠（七）”。', '第四个人用手指枪指向某人喊“빵（砰）！”。', '被打中的人不动，左右两边的人举起双手喊“啊！”。反应错或慢了的人输。'], '最常见的错误是被打中的人自己喊了出来。'],
    ja: ['007バン', '공공칠빵 · コンコンチルパン', '指さしながら「ゼロ」「ゼロ」「セブン」、最後に「バン！」。撃たれた人の両隣が反応するゲーム。', ['最初の人が誰かを指して「コン（0）」、指された人が別の人を指して「コン」、次の人が「チル（7）」。', '4人目が指鉄砲で誰かを撃って「パン！（バン）」。', '撃たれた人は動かず、両隣の人が両手を挙げて「うわっ！」。間違えた人の負けです。'], 'いちばん多いミスは、撃たれた本人が反応してしまうことです。'],
  },
  cham: {
    en: ['Cham Cham Cham', '참참참 · cham-cham-cham', 'On the third “cham!”, turn your head — if it matches the arrow, you lose.', ['Everyone faces the screen.', 'The screen counts “cham, cham, cham!” and shows an arrow left or right.', 'Turn your head on the third beat. Same direction as the arrow means you are out.'], 'Works for two people or a whole hall watching one big screen.'],
    zh: ['参参参（Cham Cham Cham）', '참참참 · cham-cham-cham', '喊到第三声“참！”时转头，和箭头同方向就输。', ['所有人正对屏幕。', '屏幕喊“참、참、참！”并显示向左或向右的箭头。', '在第三拍转头，和箭头方向相同的人出局。'], '两个人能玩，整个会场看着大屏幕也能玩。'],
    ja: ['チャムチャムチャム（あっち向いてホイ）', '참참참 · チャムチャムチャム', '3回目の「チャム！」で顔を向け、矢印と同じ方向なら負け。', ['全員が画面を正面から見ます。', '画面が「チャム、チャム、チャム！」と数えて左右の矢印を出します。', '3拍目で顔を向け、矢印と同じ方向だった人の負けです。'], '日本の「あっち向いてホイ」とほぼ同じ。2人でも大人数でも遊べます。'],
  },
  dice: {
    en: ['Dice Roller', '주사위 굴리기', 'Roll one to six dice on your phone — tap or shake.', ['Choose how many dice to roll.', 'Tap “roll” or shake the phone.', 'The faces and the total appear, with past rolls listed below.'], ''],
    zh: ['掷骰子', '주사위 굴리기', '在手机上掷1到6个骰子，点一下或摇一摇。', ['选择骰子个数。', '点“掷”或摇动手机。', '显示点数和总和，下方保留之前的结果。'], ''],
    ja: ['サイコロ', '주사위 굴리기', 'スマホでサイコロを1〜6個。タップか振るだけ。', ['サイコロの数を選びます。', '「振る」を押すかスマホを振ります。', '出た目と合計が表示され、下に履歴が残ります。'], ''],
  },
  coin: {
    en: ['Coin Flip', '동전 던지기', 'Heads or tails — or write your own two options on the coin.', ['Keep heads and tails, or type two choices.', 'Tap “flip”.', 'The coin spins and lands; the tally is kept below.'], ''],
    zh: ['抛硬币', '동전 던지기', '正面还是反面，也可以在硬币两面写上自己的选项。', ['用正面和反面，或输入两个选项。', '点“抛”。', '硬币旋转后落下，下方记录次数。'], ''],
    ja: ['コイントス', '동전 던지기', '表か裏か。コインの両面に好きな選択肢を書くこともできます。', ['表・裏のまま、または選択肢を2つ入力します。', '「投げる」を押します。', 'コインが回って止まり、下に回数が残ります。'], ''],
  },
  race: {
    en: ['Random Race', '달리기 경주', 'Type in names and watch them race — last place takes the penalty.', ['Enter two to ten names.', 'Tap “start”. Every runner’s speed changes at random along the way.', 'The finishing order is the result.'], 'Put it on a TV and cheer like a sports day.'],
    zh: ['随机赛跑', '달리기 경주', '输入名字看他们赛跑，最后一名受罚。', ['输入2到10个名字。', '点“出发”，每位选手的速度途中随机变化。', '到达终点的顺序就是结果。'], '投到电视上，像运动会一样加油。'],
    ja: ['ランダムかけっこ', '달리기 경주', '名前を入れるとレースが始まり、最下位が罰ゲーム。', ['2〜10人の名前を入れます。', '「スタート」を押すと、それぞれの速さが途中でランダムに変わります。', 'ゴールした順番が結果です。'], 'テレビに映して運動会のように応援しましょう。'],
  },
  crocodile: {
    en: ['Crocodile Teeth', '악어 이빨', 'Take turns pressing a tooth. Press the wrong one and the crocodile snaps.', ['Put the phone in the middle and take turns pressing one tooth.', 'Safe teeth go down and the turn passes.', 'Whoever presses the hidden tooth makes the crocodile bite — and takes the penalty.'], ''],
    zh: ['鳄鱼拔牙', '악어 이빨', '轮流按一颗牙，按到隐藏的那颗鳄鱼就咬下来。', ['把手机放在中间，轮流按一颗牙。', '安全的牙会缩进去，轮到下一个人。', '按到隐藏的牙，鳄鱼合嘴，那个人受罚。'], ''],
    ja: ['ワニの歯', '악어 이빨', '順番に歯を1本ずつ押し、ハズレを押すとワニがガブリ。', ['スマホを真ん中に置き、順番に歯を1本押します。', 'セーフの歯は引っ込み、次の人の番です。', '隠れたハズレの歯を押した人が罰ゲームです。'], ''],
  },
  omok: {
    en: ['Omok (Five in a Row)', '오목 · o-mok', 'Gomoku for two on one phone: first to line up five stones wins.', ['Black goes first; take turns tapping to place a stone.', 'Block your opponent when they reach four.', 'Five in a row — across, down or diagonally — wins.'], ''],
    zh: ['五子棋', '오목 · o-mok', '一部手机两人对下，先连成五子者胜。', ['黑棋先下，轮流点击落子。', '对方连成四子时要堵住。', '横、竖、斜任意方向连成五子获胜。'], ''],
    ja: ['五目並べ（オモク）', '오목 · オモク', 'スマホ1台で二人対戦。先に5つ並べた人の勝ち。', ['黒が先手。交互にタップして石を置きます。', '相手が4つ並べたら必ず止めます。', '縦・横・斜めのどれかで5つ並べたら勝ちです。'], ''],
  },
  connect4: {
    en: ['Four in a Row', '사목 · sa-mok', 'Drop discs into a column and connect four before your opponent does.', ['Take turns choosing a column; the disc drops to the lowest empty spot.', 'Block three in a row before it becomes four.', 'Four in a line in any direction wins.'], ''],
    zh: ['四子连珠', '사목 · sa-mok', '把棋子投入竖列，比对手先连成四子。', ['轮流选择一列，棋子落到最下面的空位。', '对方连成三子时要堵住。', '任意方向连成四子获胜。'], ''],
    ja: ['四目並べ', '사목 · サモク', '列を選んで駒を落とし、先に4つ並べた人の勝ち。', ['交互に列を選ぶと、駒がいちばん下の空きに落ちます。', '相手が3つ並べたら4つ目を止めます。', 'どの方向でも4つ並べたら勝ちです。'], ''],
  },
  2048: {
    en: ['2048', '2048', 'Slide the tiles and merge matching numbers to reach 2048.', ['Swipe in any direction; every tile slides that way.', 'Two tiles with the same number merge into one and add to your score.', 'The game ends when no move is left. Your score is the record.'], ''],
    zh: ['2048', '2048', '滑动方块，合并相同数字，目标是2048。', ['向任意方向滑动，所有方块都会朝那个方向移动。', '相同数字相撞会合并，并加到得分里。', '无法再移动时结束，得分就是纪录。'], ''],
    ja: ['2048', '2048', 'タイルをスライドして同じ数字を合体、2048を目指すパズル。', ['好きな方向にスワイプすると、全部のタイルがその方向へ動きます。', '同じ数字がぶつかると合体して得点になります。', '動かせなくなったら終了。得点が記録です。'], ''],
  },
  mines: {
    en: ['Minesweeper', '지뢰찾기', 'Open every safe square on a 9×9 board without touching the ten mines.', ['Tap a square to open it. A number shows how many mines touch it.', 'Switch on flag mode to mark squares you think are mines.', 'Open all safe squares to win; your time is the record.'], ''],
    zh: ['扫雷', '지뢰찾기', '在9×9的棋盘上避开十颗雷，打开所有安全格。', ['点击格子打开，数字表示周围有几颗雷。', '打开旗子模式可以标记你认为是雷的格子。', '打开全部安全格即获胜，用时就是纪录。'], ''],
    ja: ['マインスイーパー', '지뢰찾기', '9×9の盤で地雷10個を避けて安全なマスを全部開けるパズル。', ['マスをタップして開けます。数字は周りにある地雷の数です。', '旗モードにすると地雷だと思うマスに印を付けられます。', '安全なマスを全部開けたらクリア。タイムが記録です。'], ''],
  },
};

// 묶음: 외국어 페이지에서 어떤 게임을 어디에 보여 줄지
export const GROUPS = {
  party: ['369', 'br31', 'apt', 'bunny', 'strawberry', 'subway', 'death', 'zero', 'nunchi', 'fold', 'king', 'truth-or-mission', 'never', 'balance', 'liar', 'mafia', 'yut', 'rps-king', 'mukjjippa', '007bang', 'cham'],
  tools: ['ladder', 'roulette', 'bottle', 'pick', 'dice', 'coin', 'race', 'crocodile', 'omok', 'connect4'],
  solo: ['reaction', 'order25', 'memory', 'timing10', 'oddcolor', '2048', 'mines'],
};

// 화면 글
export const UI = {
  en: {
    siteName: 'NOLDA', tagline: 'Party games you can play right now, together',
    nav: [['/en/games', 'Games'], ['/en/korean-drinking-games', 'Korean drinking games'], ['/en/tools', 'Random tools'], ['/en/solo', 'Solo games'], ['/en/about', 'About']],
    heroH: 'What shall<br>we play?', heroP: 'Korean party and drinking games, explained in English — plus random pickers and solo challenges that work in any language. No app, no sign-up.',
    heroBtn: 'Find a game', heroBtn2: 'Korean drinking games',
    secParty: 'Korean party & drinking games', secPartyP: 'The games you will actually see at a Korean MT, company dinner or night out — with rules in plain English.',
    secTools: 'No-language-needed tools', secToolsP: 'Ladder, roulette, spin the bottle — tap and play, whatever language your group speaks.',
    secSolo: 'Solo brain games', secSoloP: 'One-minute challenges with a score to beat.',
    secTv: 'Play on the TV', secTvP: 'Open the big screen on a TV or laptop, scan the QR code and everyone joins on their own phone.',
    note: 'Game screens are in Korean, but buttons, numbers and icons make them easy to follow. Keep this page open for the rules.',
    play: 'Play now', rules: 'How to play', tip: 'Tip', players: 'Players', time: 'Time', korean: 'In Korean', more: 'More games', back: 'All games', koSite: 'Korean site (full)', people: (a, b) => (a === b ? `${a}` : `${a}–${b}`), all: 'See all',
    aboutH: 'About NOLDA', guideH: 'Korean Drinking Games: Rules for Every Night Out',
    langNote: 'This screen is in Korean. Tap the big button to start — the rest works the same in any language.', backToRules: 'Back to the rules',
    foot: 'Operated by', crumbHome: 'Home',
  },
  zh: {
    siteName: 'NOLDA', tagline: '大家一起马上就能玩的网页派对游戏',
    nav: [['/zh/games', '游戏'], ['/zh/korean-drinking-games', '韩国酒桌游戏'], ['/zh/tools', '随机工具'], ['/zh/solo', '单人游戏'], ['/zh/about', '关于我们']],
    heroH: '玩点<br>什么好呢？', heroP: '用中文讲清楚韩国的派对游戏和酒桌游戏，还有不分语言都能用的随机工具和单人挑战。无需下载，无需注册。',
    heroBtn: '找游戏', heroBtn2: '韩国酒桌游戏',
    secParty: '韩国派对·酒桌游戏', secPartyP: '韩国大学MT、公司聚餐、朋友聚会上真正会玩的游戏，规则用中文说明。',
    secTools: '不需要语言的工具', secToolsP: '爬梯子、转盘、转瓶子，点一下就能玩，不管大家说什么语言。',
    secSolo: '单人益智游戏', secSoloP: '一分钟一局，挑战自己的纪录。',
    secTv: '在电视上一起玩', secTvP: '在电视或笔记本上打开大屏幕，扫二维码，大家用自己的手机参加。',
    note: '游戏画面是韩语，但按钮、数字和图标都很直观。玩的时候可以把这一页的规则放在旁边。',
    play: '马上玩', rules: '玩法', tip: '小贴士', players: '人数', time: '时间', korean: '韩语名称', more: '更多游戏', back: '全部游戏', koSite: '韩语完整版', people: (a, b) => (a === b ? `${a}人` : `${a}–${b}人`), all: '查看全部',
    aboutH: '关于 NOLDA', guideH: '韩国酒桌游戏规则大全',
    langNote: '这个画面是韩语。点大按钮就能开始，其他操作不分语言都一样。', backToRules: '返回规则',
    foot: '运营', crumbHome: '首页',
  },
  ja: {
    siteName: 'NOLDA', tagline: 'みんなですぐ遊べるウェブのパーティーゲーム',
    nav: [['/ja/games', 'ゲーム'], ['/ja/korean-drinking-games', '韓国の飲み会ゲーム'], ['/ja/tools', 'ランダムツール'], ['/ja/solo', 'ひとり遊び'], ['/ja/about', 'NOLDAについて']],
    heroH: '何して<br>遊ぶ？', heroP: '韓国のパーティーゲームや飲み会ゲームを日本語で解説。言葉がいらないランダムツールやひとり用チャレンジもあります。アプリも登録も不要です。',
    heroBtn: 'ゲームをさがす', heroBtn2: '韓国の飲み会ゲーム',
    secParty: '韓国のパーティー・飲み会ゲーム', secPartyP: '韓国の大学MT、会社の飲み会、友だちとの集まりで実際に遊ばれているゲームを日本語のルールで。',
    secTools: '言葉がいらないツール', secToolsP: 'あみだくじ、ルーレット、瓶回し。どんな言語のグループでもタップするだけ。',
    secSolo: 'ひとりで脳トレ', secSoloP: '1分で終わる、記録に挑戦するゲーム。',
    secTv: 'テレビでみんなで', secTvP: 'テレビやノートPCで大画面を開き、QRコードを読み取れば各自のスマホで参加できます。',
    note: 'ゲーム画面は韓国語ですが、ボタンや数字、アイコンでわかりやすくなっています。遊ぶ間はこのページのルールを開いておいてください。',
    play: '今すぐ遊ぶ', rules: '遊び方', tip: 'コツ', players: '人数', time: '時間', korean: '韓国語名', more: 'ほかのゲーム', back: 'ゲーム一覧', koSite: '韓国語の完全版', people: (a, b) => (a === b ? `${a}人` : `${a}〜${b}人`), all: 'すべて見る',
    aboutH: 'NOLDAについて', guideH: '韓国の飲み会ゲーム ルールまとめ',
    langNote: 'この画面は韓国語です。大きなボタンを押せば始まります。ほかの操作は言語に関係なく同じです。', backToRules: 'ルールに戻る',
    foot: '運営', crumbHome: 'ホーム',
  },
};

// 한국 술자리 게임 안내(외국어) — 소개, 술자리 예절, 자주 묻는 것
export const DRINK_GUIDE = {
  en: {
    desc: 'Rules for 21 Korean party and drinking games — 369, Baskin Robbins 31, the APT. game, Bunny Bunny, the nunchi game and more — plus drinking etiquette for your first Korean night out.',
    intro: ['Korean nights out run on games. At university MTs, company dinners and late-night pocha tables, someone will start a chant and everyone joins in — and the person who slips up takes a small penalty. You do not need to speak Korean to play most of them; the rhythm, the counting and the laughing are universal.', 'Below are the games you are most likely to meet, with the Korean name so you can recognize it when someone shouts it. Penalties do not have to be drinks: a silly pose, a song line or a compliment works just as well.'],
    etiquetteH: 'Korean drinking etiquette in 30 seconds',
    etiquette: ['Pour for others, not yourself — and hold the bottle with two hands when pouring for someone older.', 'When an older person pours for you, hold your glass with both hands.', 'Turning your head slightly away when you drink in front of elders is polite, not required among friends.', '“Geonbae!” means cheers. “One shot” is a suggestion, never an obligation — saying “I’ll pass” is fine.'],
    faq: [['Do I have to drink to play?', 'No. Every game here works with non-alcoholic penalties, and NOLDA’s default penalties contain no drinking at all.'], ['Which game is easiest for foreigners?', 'Baskin Robbins 31, the APT. game and Rock-Paper-Scissors King — they rely on numbers and hand moves, not Korean words.'], ['What is the APT. game?', 'A hand-stacking game where everyone piles hands in the middle and counts floors; it inspired the 2024 hit song “APT.”']],
  },
  zh: {
    desc: '21款韩国派对·酒桌游戏的规则：369、31冰淇淋、公寓游戏（APT.）、兔子兔子、看眼色游戏等，以及第一次参加韩国酒局要知道的酒桌礼仪。',
    intro: ['韩国的聚会离不开游戏。大学MT、公司聚餐、深夜路边摊，总会有人带头喊口号，大家跟着一起玩，出错的人接受小小的惩罚。大部分游戏不会韩语也能玩，节奏、数数和笑声是相通的。', '下面整理了最常遇到的游戏，并附上韩语名称，有人喊出来时你就能认出来。惩罚不一定是喝酒，做个搞笑动作、唱一句歌、说一句夸奖都可以。'],
    etiquetteH: '30秒了解韩国酒桌礼仪',
    etiquette: ['给别人倒酒，不给自己倒；给长辈倒酒时双手拿瓶。', '长辈给你倒酒时，用双手扶着酒杯。', '在长辈面前喝酒时稍微侧过头是礼貌，朋友之间不必。', '“건배（干杯）”就是干杯。“一口干”只是提议，说“我就不喝了”也完全没问题。'],
    faq: [['不喝酒也能玩吗？', '可以。这里的所有游戏都能用不喝酒的惩罚，NOLDA的默认惩罚完全不含喝酒。'], ['外国人最容易上手的是哪个？', '数到31、公寓游戏和石头剪刀布之王，靠的是数字和手势，不需要韩语。'], ['公寓游戏（APT.）是什么？', '大家把手叠在中间数楼层的游戏，2024年的热门歌曲《APT.》就是从这里得到灵感的。']],
  },
  ja: {
    desc: '369、サーティワン、アパートゲーム（APT.）、バニーバニー、ヌンチゲームなど韓国のパーティー・飲み会ゲーム21種のルールと、はじめての韓国の飲み会で知っておきたいマナー。',
    intro: ['韓国の飲み会や集まりにはゲームがつきものです。大学のMT、会社の飲み会、深夜のポチャで誰かが掛け声を始めると全員が乗ってきて、間違えた人がちょっとした罰ゲームを受けます。ほとんどのゲームは韓国語ができなくても遊べます。リズムと数字と笑いは万国共通です。', 'よく出会うゲームを韓国語の名前と一緒にまとめました。誰かが叫んだらすぐわかるはずです。罰ゲームはお酒でなくても大丈夫。変顔、歌のワンフレーズ、ほめ言葉でも十分盛り上がります。'],
    etiquetteH: '30秒でわかる韓国の飲み会マナー',
    etiquette: ['お酒は自分ではなく相手に注ぎます。目上の人に注ぐときは両手で瓶を持ちます。', '目上の人に注いでもらうときは両手でグラスを持ちます。', '目上の人の前で飲むときは少し顔を横に向けるのが礼儀。友だち同士なら気にしなくて大丈夫です。', '「コンベ」は乾杯のこと。「ワンショット」は提案であって義務ではありません。「パスします」で大丈夫です。'],
    faq: [['お酒を飲まなくても遊べますか？', 'はい。ここのゲームはすべてお酒なしの罰ゲームで遊べます。NOLDAの基本の罰ゲームにはお酒が一切入っていません。'], ['外国人にいちばん簡単なのは？', 'サーティワン、アパートゲーム、じゃんけん王です。韓国語ではなく数字と手の動きで遊べます。'], ['アパートゲーム（APT.）とは？', '全員が手を重ねて階数を数えるゲームで、2024年のヒット曲「APT.」のもとになりました。']],
  },
};

export const ABOUT = {
  en: ['NOLDA (놀다, “to play” in Korean) is a web platform of party games for every kind of get-together — from company events of hundreds to a quiet evening for two. Pick how many people and what kind of group, and NOLDA suggests a game, explains the rules and runs it on screen.', 'Everything is free and runs in the browser. Penalties are alcohol-free by default and anyone can pass at any time. The full Korean site has over 100 games, a TV mode where everyone plays on their own phone, a community board and weekly rankings.'],
  zh: ['NOLDA（놀다，韩语意为“玩”）是一个网页派对游戏平台，适合从几百人的公司活动到两个人的安静夜晚。选好人数和关系，NOLDA就会推荐游戏、讲解规则并在屏幕上帮你主持。', '所有功能免费，在浏览器里就能用。默认惩罚不含酒，任何人随时都可以跳过。韩语完整版有100多款游戏、大家用各自手机参加的电视模式、社区和每周排行榜。'],
  ja: ['NOLDA（놀다、韓国語で「遊ぶ」）は、数百人の会社イベントから二人の静かな夜まで、あらゆる集まりのためのウェブのパーティーゲームプラットフォームです。人数と関係を選ぶと、ゲームをおすすめし、ルールを説明し、画面で進行まで手伝います。', 'すべて無料で、ブラウザだけで使えます。罰ゲームは基本的にお酒なしで、誰でもいつでもパスできます。韓国語の完全版には100種類以上のゲーム、各自のスマホで参加するテレビモード、コミュニティ、週間ランキングがあります。'],
};
