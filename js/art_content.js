'use strict';
// =====================================================
//  扩展内容精绘像素美术（ArtContent）
//  1) 22 种独立手绘精美鱼类与海洋/秘洞生物 20x20 像素贴图
//  2) 10 种全新作物与鲜花 4 阶段田地贴图 + 16x16 精致图标
//  3) 5 座全新标志性建筑（云边钟楼 / 玻璃浪漫花房 / 海风咖啡馆 / 山丘天文台 / 湖心飞檐凉亭）
// =====================================================
const ArtContent = { buildingCache: {} };

// ------------------- 1. 22 种独一无二的精美鱼类 20x20 像素贴图 -------------------
ArtContent.makeFishSprite = function (id) {
  const W = 20, H = 20, c = U.canvas(W, H), g = c.ctx;
  const eye = (x, y, hi = true) => { R(g, x, y, 2, 2, OUT); if (hi) P(g, x, y, '#ffffff'); };

  switch (id) {
    case 'crucian': // 小鲫鱼：银绿背、柔和鱼鳞弧光
      ellFill(g, 10, 10, 6.2, 3.8, '#8fa692');
      ellFill(g, 10, 11.4, 5.4, 2.3, '#d6e2d4');
      ellFill(g, 10, 8.2, 4.8, 1.5, '#68826e');
      // 尾鳍 & 背鳍 & 腹鳍
      R(g, 2, 7, 3, 2, '#7d9480'); R(g, 2, 11, 3, 2, '#7d9480'); R(g, 3, 9, 2, 2, '#a6bca8');
      R(g, 7, 5, 6, 2, '#728c76'); R(g, 9, 13, 3, 2, '#b0c2b2');
      P(g, 8, 9, '#eef5ec'); P(g, 10, 9, '#eef5ec'); P(g, 9, 10, '#eef5ec');
      eye(13, 8);
      break;

    case 'bass': // 青鲈鱼：流线型翠绿虎纹鱼身、宽尾鳍
      ellFill(g, 10, 10, 6.8, 3.6, '#4f8c5c');
      ellFill(g, 10, 11.6, 5.8, 1.8, '#cde6c8');
      R(g, 1, 7, 3, 6, '#3e744a'); R(g, 2, 8, 2, 4, '#5ea26c');
      R(g, 6, 5, 7, 2, '#3d7249'); R(g, 10, 13, 4, 2, '#84b888');
      for (const sx of [6, 9, 12]) { R(g, sx, 7, 1, 3, '#2b5436'); P(g, sx + 1, 8, '#2b5436'); }
      P(g, 16, 10, '#366842'); // 标志大嘴线
      eye(13, 8);
      break;

    case 'trout': // 虹鳟鱼：银青背 + 粉红彩虹侧线 + 细黑斑点
      ellFill(g, 10, 10, 7.0, 3.3, '#72a0b8');
      ellFill(g, 10, 11.4, 6.2, 1.7, '#eef6fc');
      R(g, 5, 10, 10, 1, '#ff8eb0'); // 标志彩虹粉线！
      R(g, 6, 9, 8, 1, '#ffb8cc');
      R(g, 1, 7, 3, 6, '#5c8aa4'); R(g, 2, 9, 2, 2, '#8ab8ce');
      R(g, 7, 5, 5, 2, '#5c8aa4'); R(g, 9, 13, 3, 2, '#c8dce8');
      for (const [dx, dy] of [[6, 8], [8, 7], [10, 8], [12, 7], [7, 7]]) P(g, dx, dy, '#38586e');
      eye(14, 8);
      break;

    case 'catfish': // 胡子鲶鱼：敦实深蓝灰身躯 + 标志长弯胡须！
      ellFill(g, 9, 10, 6.8, 3.8, '#586274');
      ellFill(g, 10, 11.8, 5.6, 1.8, '#b6bcc8');
      ellFill(g, 9, 8.2, 5.2, 1.6, '#40485a');
      R(g, 1, 8, 3, 5, '#475062'); R(g, 7, 5, 4, 2, '#475062');
      // 飘逸长胡须！
      R(g, 15, 11, 3, 1, '#3b2a3a'); P(g, 18, 12, '#3b2a3a'); P(g, 18, 13, '#3b2a3a');
      R(g, 14, 12, 2, 1, '#3b2a3a'); P(g, 16, 13, '#3b2a3a'); P(g, 16, 14, '#3b2a3a');
      eye(13, 8);
      break;

    case 'salmon': // 樱花鲑鱼：修长珊瑚粉红身 + 银绿脊背 + 勾吻
      ellFill(g, 10, 10, 7.2, 3.4, '#ec7e70');
      ellFill(g, 10, 8.2, 6.0, 1.5, '#5a8e88');
      ellFill(g, 10, 11.7, 6.0, 1.5, '#ffd4c8');
      R(g, 1, 6, 3, 3, '#4c7e7a'); R(g, 1, 11, 3, 3, '#4c7e7a'); R(g, 2, 9, 2, 2, '#f09488');
      R(g, 7, 5, 5, 2, '#5a8e88'); R(g, 9, 13, 4, 2, '#f4a296');
      P(g, 17, 10, '#c85a50'); P(g, 16, 11, '#c85a50');
      eye(14, 8);
      break;

    case 'goldfish': // 琉金小金鱼：圆鼓鼓橘金肚 + 华丽飘逸大纱尾！
      // 大飘逸双纱尾
      ellFill(g, 4, 7, 3.2, 2.6, '#ff9038'); ellFill(g, 4, 13, 3.2, 2.6, '#ff9038');
      ellFill(g, 3, 7, 2, 1.6, '#ffd478'); ellFill(g, 3, 13, 2, 1.6, '#ffd478');
      // 圆润小胖身
      ellFill(g, 11, 10, 5.2, 4.4, '#ff7e28');
      ellFill(g, 11, 11.6, 4.2, 2.6, '#ffd878');
      ellFill(g, 10, 7.8, 3.6, 1.8, '#ff5622');
      // 飘逸高背鳍
      R(g, 8, 3, 5, 3, '#ff9a42'); R(g, 9, 3, 3, 1, '#ffe498');
      R(g, 10, 14, 3, 2, '#ffa84c');
      eye(13, 8);
      break;

    case 'koi': // 星湖锦鲤：典雅雪白底 + 朱红大斑 + 墨黑点缀（大正三色！）
      ellFill(g, 10, 10, 6.8, 3.8, '#fff8f2');
      ellFill(g, 9, 8.8, 3.4, 2.3, '#f04a38'); // 头部朱红丹顶斑
      ellFill(g, 13, 9.2, 2.4, 2.0, '#f04a38');
      R(g, 6, 9, 2, 2, '#3a3244'); P(g, 11, 11, '#3a3244'); // 墨斑
      // 飘逸雪白尾鳍 & 胸鳍
      R(g, 1, 6, 4, 3, '#ffeae2'); R(g, 1, 11, 4, 3, '#ffeae2'); R(g, 3, 9, 2, 2, '#ff785a');
      R(g, 7, 5, 5, 2, '#fff0e8'); R(g, 10, 13, 4, 2, '#ffe0d4');
      P(g, 16, 11, '#f08a6a'); P(g, 17, 12, '#f08a6a'); // 锦鲤小须
      eye(14, 8);
      break;

    case 'lotus_carp': // 莲影仙鲤（传说）：樱粉雪白渐层 + 碧荷金羽尾 + 头顶小金冠！
      // 盛放莲瓣般的大尾鳍
      ellFill(g, 4, 7, 3.4, 2.8, '#ff8eb6'); ellFill(g, 4, 13, 3.4, 2.8, '#7ad8a4');
      ellFill(g, 3, 7, 2.0, 1.6, '#ffe0ec'); ellFill(g, 3, 13, 2.0, 1.6, '#d0ffe4');
      ellFill(g, 11, 10, 5.6, 4.0, '#fff4f8');
      ellFill(g, 10, 9, 4.2, 2.6, '#ff9ec0');
      R(g, 8, 4, 5, 3, '#72ce9c'); R(g, 9, 4, 3, 1, '#ffe680');
      // 头顶小金冠
      P(g, 13, 5, '#ffd440'); P(g, 14, 4, '#fff6a8'); P(g, 15, 5, '#ffd440');
      P(g, 9, 9, '#fff6c4'); P(g, 11, 11, '#fff6c4');
      eye(14, 8);
      break;

    case 'sardine': // 银沙丁鱼：修长流线海蓝银背
      ellFill(g, 10, 10, 7.4, 2.5, '#5b96d4');
      ellFill(g, 10, 11.2, 6.8, 1.4, '#e6f4ff');
      R(g, 5, 9, 10, 1, '#9cd2ff');
      R(g, 1, 7, 2, 2, '#4a80bc'); R(g, 1, 11, 2, 2, '#4a80bc'); P(g, 2, 9, '#9cd2ff'); P(g, 2, 10, '#9cd2ff');
      R(g, 8, 6, 4, 2, '#4a80bc');
      eye(15, 9);
      break;

    case 'clownfish': // 珊瑚小丑鱼：经典亮橘 + 三道雪白黑边宽条纹！
      ellFill(g, 10, 10, 6.2, 4.2, '#ff7a28');
      ellFill(g, 10, 8.6, 5.2, 1.8, '#ff9a44');
      // 尾鳍 & 圆背鳍
      ellFill(g, 3, 10, 2.8, 3.2, '#ff7a28'); R(g, 1, 8, 1, 4, '#2e2230');
      R(g, 7, 4, 6, 2, '#ff8832'); R(g, 7, 4, 6, 1, '#2e2230');
      R(g, 9, 14, 4, 2, '#ff8832');
      // 三道标志白纹（带细黑边）
      for (const bx of [5, 9, 13]) {
        R(g, bx - 1, 6, 3, 8, '#3b2a3a');
        R(g, bx, 6, 1, 8, '#ffffff');
      }
      R(g, 9, 6, 2, 8, '#ffffff');
      eye(14, 8);
      break;

    case 'blue_tang': // 蓝调吊鱼（多莉）：宝蓝鱼身 + 亮金黄三角尾 + 深黑花纹！
      // 亮黄三角尾鳍
      R(g, 1, 7, 4, 6, '#ffd43b'); R(g, 2, 8, 3, 4, '#ffe878');
      ellFill(g, 11, 10, 5.8, 4.4, '#2c72e0');
      ellFill(g, 11, 8.4, 4.6, 2.0, '#4c94ff');
      // 标志黑色调色盘纹
      R(g, 7, 6, 6, 2, '#1e2238'); R(g, 6, 8, 3, 2, '#1e2238'); R(g, 10, 8, 2, 2, '#1e2238');
      // 蓝黄边鳍
      R(g, 8, 4, 5, 2, '#245cc4'); R(g, 9, 14, 4, 2, '#ffd43b');
      eye(14, 8);
      break;

    case 'starfish': // 樱粉海星：立体五角星 + 珍珠白小凸点！
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        for (let r = 0; r <= 7; r++) {
          const sx = 10 + Math.cos(a) * r, sy = 10 + Math.sin(a) * r;
          const rad = Math.max(1.2, 3.0 - r * 0.28);
          ellFill(g, sx, sy, rad, rad, r < 3 ? '#ff84a8' : '#f06490');
        }
      }
      ellFill(g, 10, 10, 3.2, 3.2, '#ffa4c0');
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        P(g, Math.round(10 + Math.cos(a) * 3.5), Math.round(10 + Math.sin(a) * 3.5), '#fff4f8');
      }
      P(g, 10, 10, '#fff4f8'); P(g, 9, 9, '#3b2a3a'); P(g, 11, 9, '#3b2a3a');
      break;

    case 'puffer': // 气鼓鼓河豚：圆滚滚金黄刺球 + 白肚皮 + 呆萌圆眼！
      // 外圈小刺
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        P(g, Math.round(10 + Math.cos(a) * 7.6), Math.round(10 + Math.sin(a) * 6.8), '#d49a38');
      }
      ellFill(g, 10, 10, 6.4, 5.8, '#f0c458');
      ellFill(g, 10, 12.2, 5.2, 3.2, '#fff6dc');
      ellFill(g, 10, 7.6, 4.8, 2.2, '#d8a23e');
      R(g, 2, 9, 2, 3, '#e8b648'); // 小尾鳍
      for (const [dx, dy] of [[7, 7], [10, 6], [12, 7], [8, 9]]) P(g, dx, dy, '#b47c2c');
      eye(12, 8);
      P(g, 16, 10, '#e87884'); // 嘟嘟小嘴
      break;

    case 'seahorse': // 黄金海马：优雅 S 形曲颈、长吻、卷尾、背鳍小皇冠！
      // 卷曲尾巴
      ellFill(g, 9, 15, 2.6, 2.6, '#f29e38'); ellFill(g, 9, 15, 1.1, 1.1, '#00000000');
      g.clearRect(8, 14, 2, 2);
      // 弧形肚腹
      ellFill(g, 10, 11, 3.0, 3.8, '#ffb84a');
      R(g, 11, 9, 2, 5, '#ffe494'); // 亮黄腹节
      P(g, 11, 10, '#d88228'); P(g, 11, 12, '#d88228');
      // 优雅脖颈与长吻头部
      R(g, 8, 5, 3, 4, '#f29e38');
      ellFill(g, 11, 5, 3.0, 2.4, '#ffb84a');
      R(g, 13, 5, 4, 2, '#f29e38'); P(g, 16, 5, '#ffe494'); // 长吻
      // 冠刺与透明小背鳍
      P(g, 9, 2, '#ffe494'); P(g, 11, 2, '#ffd058');
      R(g, 6, 9, 2, 4, '#ffe89e');
      eye(11, 4);
      break;

    case 'octopus': // 害羞小章鱼：圆润粉紫大头 + 害羞腮红 + 弯卷触手！
      ellFill(g, 10, 7, 5.2, 4.8, '#dc78b8');
      ellFill(g, 8.5, 5.5, 2.4, 2.0, '#ffa8dc');
      // 5 条弯卷小触手
      R(g, 4, 11, 2, 4, '#c45ca0'); P(g, 3, 15, '#c45ca0');
      R(g, 7, 12, 2, 5, '#dc78b8'); P(g, 6, 16, '#ffa8dc');
      R(g, 10, 12, 2, 5, '#c45ca0');
      R(g, 13, 12, 2, 4, '#dc78b8'); P(g, 15, 16, '#ffa8dc');
      R(g, 15, 10, 2, 3, '#c45ca0');
      // 呆萌大眼 + 腮红
      eye(7, 7); eye(11, 7);
      P(g, 6, 9, '#ff9ab8'); P(g, 13, 9, '#ff9ab8');
      R(g, 9, 9, 2, 1, '#8c366e');
      break;

    case 'jellyfish': // 月光水母：半透发光冰蓝伞盖 + 飘逸荧光触须！
      ellFill(g, 10, 7, 6.2, 4.4, '#70d4ff');
      ellFill(g, 10, 6.2, 4.8, 3.0, '#b8f0ff');
      ellFill(g, 8.5, 5, 2.2, 1.4, '#ffffff');
      R(g, 4, 8, 12, 2, '#9ce6ff');
      // 柔美波浪发光触须
      for (const [tx, col] of [[5, '#70d4ff'], [8, '#d4b8ff'], [10, '#ffffff'], [12, '#d4b8ff'], [15, '#70d4ff']]) {
        for (let y = 10; y < 18; y++) {
          const ox = Math.round(Math.sin(y * 0.9 + tx) * 0.8);
          P(g, tx + ox, y, y > 15 ? '#c4f6ff' : col);
        }
      }
      break;

    case 'sea_turtle': // 迷你绿海龟：六边形碧绿龟甲 + 四只展开小鳍足 + 可爱小龟头！
      // 四只划水小鳍足
      ellFill(g, 6, 6, 2.6, 1.6, '#74cc88'); ellFill(g, 13, 6, 2.6, 1.6, '#74cc88');
      ellFill(g, 5, 14, 2.2, 1.5, '#5eb474'); ellFill(g, 13, 14, 2.2, 1.5, '#5eb474');
      // 龟头
      ellFill(g, 16, 10, 2.6, 2.2, '#78d48c');
      eye(16, 9, false); P(g, 16, 9, '#ffffff');
      // 精致六边花纹龟甲
      ellFill(g, 9, 10, 5.6, 4.5, '#3b8c58');
      ellFill(g, 9, 10, 4.2, 3.2, '#58b474');
      R(g, 7, 8, 4, 4, '#80d494');
      R(g, 8, 9, 2, 2, '#4ea66a');
      P(g, 6, 10, '#2a6c42'); P(g, 12, 10, '#2a6c42'); P(g, 9, 7, '#2a6c42'); P(g, 9, 13, '#2a6c42');
      break;

    case 'marlin': // 星海旗鱼：超长银蓝剑吻 + 高耸帆状海蓝背鳍！
      // 标志高大帆状背鳍
      for (let x = 5; x <= 12; x++) {
        const fh = Math.round(6 - Math.abs(x - 8.5) * 0.8);
        R(g, x, 9 - fh, 1, fh, x % 2 ? '#3e7ee6' : '#64a8ff');
      }
      // 流线银蓝鱼身
      ellFill(g, 9, 11, 5.8, 2.6, '#4888e0');
      ellFill(g, 9, 12.2, 5.2, 1.2, '#d8f0ff');
      // 标志锋利长剑吻！
      R(g, 14, 10, 5, 1, '#8ec8ff'); P(g, 18, 10, '#ffffff');
      // 新月大尾鳍
      R(g, 1, 7, 2, 3, '#366cc4'); R(g, 1, 12, 2, 3, '#366cc4'); R(g, 2, 10, 2, 2, '#64a8ff');
      eye(13, 10);
      break;

    case 'whale_shark': // 星空幼鲸（传说）：深蓝星空脊背 + 银河白点点 + 呆萌大圆头！
      ellFill(g, 10, 10, 6.8, 4.6, '#36589c');
      ellFill(g, 11, 12.2, 5.4, 2.4, '#d8eeff');
      ellFill(g, 10, 8.2, 5.6, 2.2, '#4e76c0');
      // 宽大尾鳍与小背鳍
      R(g, 1, 6, 3, 4, '#2d4b88'); R(g, 1, 11, 3, 3, '#2d4b88'); R(g, 3, 9, 2, 2, '#4e76c0');
      R(g, 7, 4, 4, 2, '#2d4b88'); R(g, 10, 14, 4, 2, '#5c84cc');
      // 标志满背银河星点！
      for (const [sx, sy] of [[6, 8], [8, 7], [10, 8], [12, 7], [7, 10], [9, 9], [11, 10]]) P(g, sx, sy, '#e6f6ff');
      eye(14, 9);
      R(g, 15, 11, 2, 1, '#98c4ee'); // 呆萌微笑大嘴
      break;

    case 'glow_shrimp': // 琉璃星虾（秘洞）：半透冰青虾身 + 弯弯虾节 + 超长发光触须！
      ellFill(g, 9, 10, 4.8, 2.8, '#58dce8');
      ellFill(g, 10, 9.2, 3.6, 1.6, '#b8fbff');
      // 弯节尾巴
      R(g, 3, 11, 3, 3, '#44b8d0'); R(g, 2, 13, 3, 2, '#9ef4ff');
      // 透明节纹
      P(g, 7, 9, '#ffffff'); P(g, 9, 9, '#ffffff'); P(g, 11, 9, '#ffffff');
      // 超长发光触须！
      R(g, 14, 8, 4, 1, '#b8fbff'); P(g, 18, 7, '#ffffff');
      R(g, 14, 10, 3, 1, '#7cf0ff'); P(g, 17, 11, '#b8fbff');
      // 细小步足
      for (const lx of [7, 9, 11]) P(g, lx, 13, '#98e8f8');
      eye(13, 8);
      break;

    case 'moonfish': // 月光天使鱼（秘洞）：优雅新月形修长上下翼鳍 + 银月光晕！
      // 飘逸如弦月的上下长翼鳍
      for (let i = 0; i < 6; i++) {
        R(g, 10 - i, 2 + i, 3, 1, i < 2 ? '#e6f2ff' : '#8ec4ff');
        R(g, 10 - i, 17 - i, 3, 1, i < 2 ? '#e6f2ff' : '#8ec4ff');
      }
      ellFill(g, 10, 10, 4.8, 4.6, '#84b8f8');
      ellFill(g, 10, 10, 3.2, 3.0, '#d8eeff');
      R(g, 3, 8, 3, 4, '#a4d0ff');
      P(g, 9, 9, '#fff8c8'); P(g, 11, 11, '#ffffff');
      eye(12, 9);
      break;

    case 'crystal_koi': // 水晶灵鲤（秘洞传说）：紫罗兰半透水晶鱼身 + 彩虹星晶尾羽！
      // 紫粉蓝三色晶簇飘尾
      ellFill(g, 4, 7, 3.4, 2.8, '#b882ff'); ellFill(g, 4, 13, 3.4, 2.8, '#76d8ff');
      P(g, 2, 6, '#ffffff'); P(g, 2, 14, '#ffffff');
      ellFill(g, 11, 10, 5.6, 3.8, '#c892ff');
      ellFill(g, 11, 9.2, 4.2, 2.2, '#f0d8ff');
      ellFill(g, 11, 11.4, 4.2, 1.4, '#88d8ff');
      R(g, 8, 4, 5, 3, '#ff9cd4'); R(g, 9, 4, 3, 1, '#ffffff');
      // 背脊棱面晶光
      P(g, 9, 8, '#ffffff'); P(g, 11, 8, '#ffffff'); P(g, 10, 10, '#fff4a8');
      eye(14, 8);
      break;

    default:
      return Art.makeIcon('fish', '#8ec4ff');
  }
  return outlined(c);
};

// ------------------- 2. 10 种全新作物与鲜花（4 阶段田地 + 精致图标） -------------------
ArtContent.addMoreCrops = function () {
  const mkStage = (w, h, fn) => { const c = U.canvas(w, h); fn(c.ctx); return outlined(c); };
  const s0 = Art.crops.strawberry[0];
  const s1 = Art.crops.strawberry[1];

  const defs = {
    wheat: [
      c => { for (const x of [4, 7, 10]) R(c, x, 5, 2, 9, '#62b05a'); for (const x of [5, 8, 11]) P(c, x, 4, '#9de07c'); },
      c => {
        for (const [x, dy] of [[3, 2], [6, 0], [9, 1], [12, 2]]) {
          R(c, x, 7 + dy, 2, 7 - dy, '#c99a44');
          R(c, x - 1, 2 + dy, 3, 6, '#f2c44c');
          P(c, x, 2 + dy, '#fff2a8'); P(c, x, 4 + dy, '#fff2a8');
        }
      },
    ],
    peach_berry: [
      c => { ellFill(c, 8, 9, 5, 4, '#4ca04c'); ellFill(c, 8, 7, 4, 3, '#72c262'); },
      c => {
        ellFill(c, 8, 10, 6, 4.5, '#3e8c48'); ellFill(c, 8, 8, 5, 3.5, '#5fae54');
        for (const [x, y] of [[5, 8], [10, 7], [8, 10]]) {
          ellFill(c, x, y, 2.3, 2.2, '#ff8ea8'); ellFill(c, x - 0.5, y - 0.6, 1.2, 1.1, '#ffd8c4');
        }
      },
    ],
    blueberry: [
      c => { ellFill(c, 8, 9, 5.5, 4.2, '#3a8448'); ellFill(c, 8, 7.5, 4.5, 3, '#58a85c'); },
      c => {
        ellFill(c, 8, 9.5, 6.2, 4.8, '#367c46'); ellFill(c, 8, 7.5, 5.2, 3.5, '#52a458');
        for (const [x, y] of [[4, 7], [7, 6], [11, 7], [5, 10], [9, 9], [12, 10], [7, 11]]) {
          R(c, x, y, 2, 2, '#4a76e2'); P(c, x, y, '#9ec4ff');
        }
      },
    ],
    corn: [
      c => { R(c, 7, 3, 2, 12, '#4ea04c'); R(c, 4, 7, 3, 2, '#6ec460'); R(c, 9, 6, 3, 2, '#6ec460'); },
      c => {
        R(c, 7, 2, 2, 14, '#489846');
        R(c, 3, 9, 4, 2, '#6cc25e'); R(c, 9, 8, 4, 2, '#6cc25e');
        // 两根饱满金黄玉米棒
        R(c, 4, 4, 3, 6, '#ffd23f'); R(c, 5, 4, 1, 5, '#fff4a8'); R(c, 4, 8, 3, 2, '#6cc25e');
        R(c, 9, 3, 3, 6, '#ffd23f'); R(c, 10, 3, 1, 5, '#fff4a8'); R(c, 9, 7, 3, 2, '#6cc25e');
      },
    ],
    grape: [
      c => { R(c, 7, 2, 2, 13, '#9c6440'); R(c, 3, 4, 10, 2, '#b87c4e'); ellFill(c, 8, 6, 4.5, 2.5, '#4da052'); },
      c => {
        R(c, 7, 2, 2, 13, '#8a5838'); R(c, 2, 4, 12, 2, '#b87c4e');
        ellFill(c, 8, 5, 6, 2.5, '#48984e'); ellFill(c, 8, 4, 5, 1.8, '#6ec264');
        // 垂挂饱满紫晶葡萄串！
        for (const gx of [5, 11]) {
          R(c, gx - 1, 7, 3, 2, '#864cd4'); R(c, gx - 1, 9, 3, 2, '#9c64e8'); P(c, gx, 11, '#864cd4');
          P(g_fix(c), gx - 1, 7, '#d8b8ff');
        }
      },
    ],
    frost_berry: [
      c => { ellFill(c, 8, 9, 5, 4, '#549aa8'); ellFill(c, 8, 7.5, 4, 3, '#82c8d8'); },
      c => {
        ellFill(c, 8, 9.5, 6, 4.5, '#4c8ea2'); ellFill(c, 8, 7.5, 5, 3.2, '#7cc6d8');
        for (const [x, y] of [[5, 7], [9, 6], [11, 9], [6, 10], [9, 11]]) {
          R(c, x, y, 2, 2, '#8ce8ff'); P(c, x, y, '#ffffff');
        }
      },
    ],
    sakura_bloom: [
      c => { R(c, 7, 6, 2, 8, '#7a5248'); ellFill(c, 8, 6, 4, 3, '#68b45c'); },
      c => {
        R(c, 7, 6, 2, 9, '#7a5248');
        for (const [x, y] of [[5, 5], [8, 3], [11, 5], [6, 8], [10, 8]]) {
          ellFill(c, x, y, 2.5, 2.2, '#ff9ec0'); P(c, x, y, '#fff0f6');
        }
      },
    ],
    lotus: [
      c => { ellFill(c, 8, 11, 6, 3, '#3c965a'); ellFill(c, 8, 10, 4.5, 2, '#62bc74'); },
      c => {
        ellFill(c, 8, 11.5, 6.5, 3, '#388e56'); ellFill(c, 8, 11, 5, 2, '#5cb870');
        // 粉白重瓣星露睡莲
        ellFill(c, 8, 7.5, 4.6, 3.2, '#ff8eb6');
        ellFill(c, 8, 6.8, 3.2, 2.4, '#ffc8dc');
        ellFill(c, 8, 6.4, 1.5, 1.2, '#ffe66e');
      },
    ],
    cosmos: [
      c => { for (const x of [5, 8, 11]) R(c, x, 6, 1, 8, '#54a450'); },
      c => {
        for (const [x, y, col] of [[4, 6, '#ff6896'], [9, 4, '#ffa4c4'], [12, 7, '#ff7ca8']]) {
          R(c, x, y + 2, 1, 13 - y, '#4ca04c');
          ellFill(c, x, y, 2.5, 2.2, col); P(c, x, y, '#ffe468');
        }
      },
    ],
    star_flower: [
      c => { R(c, 7, 6, 2, 8, '#529888'); ellFill(c, 8, 6, 3.5, 2.8, '#88b4e8'); },
      c => {
        R(c, 7, 8, 2, 7, '#4c9688'); R(c, 5, 11, 2, 2, '#70c4a8'); R(c, 9, 10, 2, 2, '#70c4a8');
        // 发光五角星辰花！
        R(c, 7, 2, 2, 9, '#d8a8ff'); R(c, 3, 5, 10, 2, '#d8a8ff');
        R(c, 5, 4, 6, 4, '#f0d8ff');
        R(c, 7, 5, 2, 2, '#fff488');
        P(c, 4, 3, '#ffffff'); P(c, 12, 3, '#ffffff');
      },
    ],
  };

  function g_fix(x) { return x; }

  for (const k in defs) {
    Art.crops[k] = [s0, s1, mkStage(16, 16, defs[k][0]), mkStage(16, 16, defs[k][1])];
  }

  // 10 种新作物/鲜花的精致 16x16 收获物图标
  const mkIcon = fn => { const c = U.canvas(14, 14); fn(c.ctx); return outlined(c); };
  Art.icons.wheat = mkIcon(g => {
    R(g, 6, 7, 2, 6, '#c8923c');
    for (let y = 2; y <= 8; y += 2) { R(g, 4, y, 3, 2, '#f2c44c'); R(g, 7, y - 1, 3, 2, '#ffd862'); P(g, 5, y, '#fff4b0'); }
  });
  Art.icons.peach_berry = mkIcon(g => {
    ellFill(g, 7, 8, 4.8, 4.4, '#ff86a4'); ellFill(g, 6, 6.8, 3.0, 2.8, '#ffd4b8'); P(g, 5, 6, '#fff6ec');
    R(g, 7, 2, 2, 2, '#5aa84a'); R(g, 9, 3, 2, 2, '#78c45a');
  });
  Art.icons.blueberry = mkIcon(g => {
    ellFill(g, 5, 8, 3.2, 3.0, '#446ed8'); ellFill(g, 9, 8, 3.2, 3.0, '#5482ee'); ellFill(g, 7, 5.5, 3.0, 2.8, '#6290f8');
    P(g, 4, 7, '#b4d6ff'); P(g, 8, 7, '#b4d6ff'); P(g, 6, 4, '#d8ecff');
    R(g, 6, 2, 3, 1, '#5aa84a');
  });
  Art.icons.corn = mkIcon(g => {
    R(g, 4, 2, 6, 9, '#ffd23f'); R(g, 5, 2, 2, 8, '#fff4a8');
    for (let y = 3; y <= 9; y += 2) P(g, 8, y, '#e0a224');
    R(g, 3, 8, 3, 5, '#5aa84a'); R(g, 8, 8, 3, 5, '#5aa84a'); R(g, 5, 10, 4, 3, '#78c45a');
  });
  Art.icons.grape = mkIcon(g => {
    R(g, 6, 1, 2, 3, '#7a4a2b'); R(g, 8, 2, 3, 2, '#5aa84a');
    for (const [x, y] of [[4, 5], [7, 5], [10, 5], [5, 7], [8, 7], [6, 9], [8, 9], [7, 11]]) {
      ellFill(g, x, y, 1.8, 1.8, '#884cd8'); P(g, x - 1, y - 1, '#d8b4ff');
    }
  });
  Art.icons.frost_berry = mkIcon(g => {
    ellFill(g, 5, 8, 3.0, 3.0, '#58c4ec'); ellFill(g, 9, 8, 3.0, 3.0, '#72d8fa'); ellFill(g, 7, 5.5, 3.0, 2.8, '#9ceeff');
    P(g, 4, 7, '#ffffff'); P(g, 8, 7, '#ffffff'); P(g, 6, 4, '#ffffff');
    R(g, 6, 2, 3, 1, '#68b8c8');
  });
  Art.icons.sakura_bloom = mkIcon(g => {
    R(g, 6, 8, 2, 5, '#7a5248');
    for (const [x, y] of [[5, 5], [9, 5], [7, 3], [7, 7]]) { ellFill(g, x, y, 2.6, 2.2, '#ff98bc'); P(g, x, y, '#fff0f6'); }
    P(g, 7, 5, '#ffd468');
  });
  Art.icons.lotus = mkIcon(g => {
    ellFill(g, 7, 10, 5.4, 2.6, '#48a464');
    ellFill(g, 7, 6.5, 4.8, 3.4, '#ff86b0'); ellFill(g, 7, 6.0, 3.0, 2.2, '#ffd0e2'); P(g, 7, 6, '#ffe668');
  });
  Art.icons.cosmos = mkIcon(g => {
    R(g, 6, 8, 2, 5, '#5aa84a');
    ellFill(g, 7, 5, 4.6, 4.2, '#ff6e9c'); ellFill(g, 7, 5, 2.6, 2.4, '#ffb6cc'); ellFill(g, 7, 5, 1.5, 1.5, '#ffe058');
  });
  Art.icons.star_flower = mkIcon(g => {
    R(g, 6, 9, 2, 4, '#549e8a');
    R(g, 6, 1, 2, 9, '#c892ff'); R(g, 2, 4, 10, 2, '#c892ff');
    R(g, 4, 3, 6, 4, '#ebd4ff'); R(g, 6, 4, 2, 2, '#fff27a');
    P(g, 3, 2, '#ffffff'); P(g, 10, 2, '#ffffff');
  });

  // 为所有新作物自动补齐种子袋图标
  for (const k in CROPS) {
    if (!Art.icons['seed_' + k]) Art.icons['seed_' + k] = Art.makeIcon('seed', CROPS[k].color);
  }
};

// ------------------- 3. 五座全新标志性浪漫建筑（高精绘外观 + 外观/内饰严格统一 + 四季雪顶/爬藤/暖灯！） -------------------

// 3a) 云边欧式尖顶钟楼（62x122）：雕花金尖塔 + 镂空铜钟楼顶 + 奶油石块砌墙 + 爬墙藤蔓 + 真实走动表盘 + 双开雕花拱门！
ArtContent.makeClockTower = function (winter) {
  const W = 62, H = 122, c = U.canvas(W, H), g = c.ctx;
  const cx = 31;
  // 精致金色避雷针、金球与风向小旗
  R(g, cx - 1, 0, 2, 11, '#d99e3c'); P(g, cx - 1, 0, '#fff2a8');
  ellFill(g, cx, 7, 2.2, 2.2, '#ffe078');
  R(g, cx + 1, 2, 7, 3, '#e85a70'); R(g, cx + 6, 3, 2, 1, '#ff9aae');
  // 鳞瓦渐变高耸红瓦尖塔顶（y = 11..44）
  for (let y = 11; y < 44; y++) {
    const p = (y - 11) / 33;
    const hw = Math.round(2 + Math.pow(p, 0.92) * 23);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const side = (x - cx) / Math.max(1, hw);
      let col;
      if (winter && y < 32 && ((y < 26) || ((x + y) % 3 !== 0))) {
        col = side < -0.1 ? '#f6fbff' : side > 0.35 ? '#c2d6ea' : '#e4f0fc';
      } else {
        const sh = ((y % 4 === 0) && ((x + (y >> 2) * 2) % 4 === 0));
        col = side < -0.25 ? (sh ? '#f08292' : '#e66c7e') : side > 0.3 ? (sh ? '#9a364c' : '#b24258') : (sh ? '#bc4a60' : '#d2586c');
      }
      P(g, x, y, col);
    }
  }
  // 华丽檐口线脚与屋檐投影
  R(g, cx - 26, 43, 52, 3, winter ? '#ffffff' : '#7a2c3e');
  R(g, cx - 25, 45, 50, 2, '#5a2232');
  // 顶部钟室镂空观景拱廊（清晰可见内部悬垂大铜钟，与登顶全景外观一致！）
  R(g, 11, 47, 40, 16, '#efe2d6');
  R(g, 11, 47, 5, 16, '#fff7f0'); R(g, 46, 47, 5, 16, '#ccb8ac');
  ellFill(g, cx, 55, 8, 6, '#342838'); R(g, cx - 8, 55, 16, 8, '#342838');
  // 悬垂古铜大钟！
  R(g, cx - 1, 49, 2, 4, '#6b432d');
  R(g, cx - 3, 52, 6, 4, '#d9a441'); R(g, cx - 4, 56, 8, 3, '#b8822c'); R(g, cx - 2, 53, 2, 3, '#fff0a8');
  P(g, cx, 59, '#ffe280');
  // 观景石栏杆
  R(g, 9, 62, 44, 3, '#c9a684'); R(g, 9, 62, 44, 1, '#f0d8bc');
  for (let bx = 12; bx <= 48; bx += 4) P(g, bx, 63, '#8a6448');

  // 钟楼奶油砂岩塔身（y = 65..117）
  R(g, 10, 65, 42, 52, '#f5eae0');
  R(g, 10, 65, 6, 52, '#fff9f2');
  R(g, 46, 65, 6, 52, '#d4c0b4');
  // 精致砌石砖缝与角落隅石（Quoins）
  for (let y = 69; y < 114; y += 6) {
    R(g, 10, y, 42, 1, 'rgba(155,130,118,0.32)');
    const q = ((y / 6) % 2) ? 5 : 3;
    R(g, 10, y, q, 5, '#e6d6c8'); R(g, 52 - q, y, q, 5, '#c2aeb0');
  }
  // 左侧攀爬青藤与点点小粉花（冬季变淡银霜藤）
  const ivC = winter ? '#9ab0c4' : '#4a9858', ivH = winter ? '#d8e8f8' : '#74c474';
  for (const [vx, vy] of [[12, 112], [13, 106], [12, 100], [14, 94], [12, 88], [13, 82]]) {
    ellFill(g, vx, vy, 2.6, 2.2, ivC); P(g, vx - 1, vy - 1, ivH);
    if (!winter && vy % 12 === 4) P(g, vx + 1, vy, '#ff88ac');
  }

  // 华贵欧式金色大表盘（cx=31, cy=80, 半径 11.5，四角雕花金饰）
  ellFill(g, cx, 80, 12.8, 12.8, '#8c5a28');
  ellFill(g, cx, 80, 11.6, 11.6, '#e2b254');
  ellFill(g, cx, 80, 9.8, 9.8, '#fffaf0');
  ellFill(g, cx, 80, 8.6, 8.6, '#fff4da');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    P(g, Math.round(cx + Math.cos(a) * 7.8), Math.round(80 + Math.sin(a) * 7.8), i % 3 === 0 ? '#8c3a48' : '#6d4c48');
  }
  P(g, cx, 80, '#c98e46');

  // 底层石腰线 + 拱形雕花橡木双开门 + 门廊双壁灯 + 彩绘拱窗
  R(g, 8, 95, 46, 3, '#c4a488'); R(g, 8, 95, 46, 1, '#ebd4be');
  ellFill(g, cx, 104, 8.5, 6.5, '#5a3828');
  // 半圆彩色玻璃气窗
  ellFill(g, cx, 104, 6.5, 4.5, '#86c8ee'); P(g, cx - 2, 102, '#ffd878'); P(g, cx + 2, 102, '#ff8eb0');
  R(g, cx - 8, 105, 16, 12, '#6b4028'); R(g, cx - 7, 106, 6, 11, '#9c623a'); R(g, cx + 1, 106, 6, 11, '#8c5430');
  R(g, cx - 7, 109, 14, 1, '#4e3022'); R(g, cx - 7, 114, 14, 1, '#4e3022'); // 铁艺门铰链
  P(g, cx - 2, 111, '#ffd458'); P(g, cx + 1, 111, '#ffd458'); // 黄铜门环
  // 两侧精致复古铁艺壁灯与拱形窄窗
  for (const wx of [15, 43]) {
    R(g, wx, 101, 4, 9, '#6e5260'); R(g, wx + 1, 102, 2, 7, '#a4dcf6'); P(g, wx + 1, 102, '#ffffff');
    R(g, wx + 1, 112, 2, 3, '#ffd87a'); // 暖壁灯
  }
  // 两级大理石台阶
  R(g, cx - 12, 117, 24, 2, '#dfd4da'); R(g, cx - 14, 119, 28, 3, '#b8aab6'); R(g, cx - 14, 119, 28, 1, '#ebe2e8');
  const o = outlined(c);
  o.ax = 32; o.ay = 120;
  o.clockCenter = { dx: 0, dy: -40 };
  o.lights = [
    { x: -10, y: -50, w: 20, h: 20, round: true },
    { x: -16, y: -18, w: 4, h: 9 },
    { x: 12,  y: -18, w: 4, h: 9 },
    { x: -6,  y: -68, w: 12, h: 10 },
  ];
  return o;
};

// 3b) 维多利亚玻璃浪漫花房（92x80）：铁艺雕花屋脊 + 弧形晶莹穹顶 + 室内花海与星露喷泉清晰可见 + 陶红矮砖墙 + 攀墙玫瑰！
ArtContent.makeGreenhouse = function (winter) {
  const W = 92, H = 80, c = U.canvas(W, H), g = c.ctx;
  const cx = 46;
  // 顶部雕花铁艺冠顶与屋脊蕾丝铁花
  ellFill(g, cx, 4, 2.5, 2.5, '#ffd868');
  R(g, cx - 1, 6, 2, 3, '#f4f0f8');
  R(g, 28, 8, 36, 2, '#f6f2fa');
  for (let x = 30; x <= 62; x += 4) P(g, x, 7, '#fff4c8');
  // 弧形玻璃穹顶（y = 10..38）
  for (let y = 10; y < 38; y++) {
    const p = (y - 10) / 28;
    const hw = Math.round(16 + Math.sin(p * Math.PI * 0.5) * 28);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const diag = (x + y * 1.4) % 19;
      let col = winter && y < 22 ? '#eef7ff' : (y < 18 ? '#cef2ff' : '#9adcf4');
      if (diag >= 0 && diag < 3) col = '#f6fdff'; // 斜向通透玻璃高光带
      P(g, x, y, col);
    }
  }
  // 精致白色铸铁穹顶弧肋（与室内北墙白铁肋条完全统一！）
  for (const rx of [16, 28, 40, 52, 64, 76]) {
    R(g, rx, 15, 2, 23, '#f8f4fc'); P(g, rx + 1, 15, '#c8c4d8');
  }
  R(g, 10, 24, 72, 1, '#e6e2f0');
  R(g, 2, 37, 88, 3, '#faf6fe'); R(g, 2, 39, 88, 1, '#aeb4c8');

  // 玻璃房墙体（y = 40..66）—— 透过通透玻璃可见内部花坛与中央星露蓝泉！
  R(g, 5, 40, 82, 26, '#bae8f8');
  R(g, 7, 42, 78, 22, '#8fd2e8');
  // 玻璃斜反射高光条
  for (let y = 42; y < 64; y++) {
    R(g, 14 + ((64 - y) >> 1), y, 3, 1, 'rgba(255,255,255,0.45)');
    R(g, 60 + ((64 - y) >> 1), y, 3, 1, 'rgba(255,255,255,0.45)');
  }
  // 透过玻璃隐约可见的悬垂花篮与五彩温室花床（与室内花床颜色完全呼应！）
  for (const hx of [19, 73]) {
    R(g, hx, 41, 1, 4, '#6b432d'); ellFill(g, hx, 46, 4, 2.5, '#4ca860');
    P(g, hx - 2, 45, '#ff80aa'); P(g, hx + 2, 45, '#ffd858');
  }
  for (const [fx, fy, col] of [[13, 58, '#ff6e98'], [22, 57, '#ffd452'], [30, 59, '#c69cff'], [62, 58, '#70b4f8'], [70, 57, '#ff8eb6'], [78, 59, '#ffe268']]) {
    ellFill(g, fx, fy + 2, 5, 4, '#3e8c50'); ellFill(g, fx - 1, fy + 1, 3, 2.5, '#64bc6c');
    R(g, fx - 2, fy - 1, 4, 2, col); P(g, fx, fy - 2, '#ffffff');
  }
  // 白色拱形窗格铁艺框
  for (let x = 5; x <= 85; x += 13) R(g, x, 40, 2, 26, '#faf6fe');
  R(g, 5, 52, 82, 1, '#f4f0fa');

  // 底座暖陶红+奶油砌砖矮墙（与室内矮砖护墙色彩 1:1 统一！）
  R(g, 4, 65, 84, 12, '#d49a82'); R(g, 4, 65, 84, 2, '#f8ece4');
  for (let y = 68; y < 76; y += 3) {
    R(g, 4, y, 84, 1, '#b67c68');
    for (let x = 6 + ((y % 6) ? 4 : 0); x < 86; x += 8) R(g, x, y, 1, 3, '#b67c68');
  }
  // 正中维多利亚双开拱顶玻璃花门 + 门廊双花藤灯 + 石阶
  ellFill(g, cx, 46, 10, 6, '#faf6fe'); ellFill(g, cx, 46, 8, 4, '#d8f4ff');
  R(g, 36, 46, 20, 31, '#faf6fe');
  R(g, 38, 48, 7, 27, '#cceeff'); R(g, 47, 48, 7, 27, '#cceeff');
  R(g, 38, 58, 7, 1, '#faf6fe'); R(g, 47, 58, 7, 1, '#faf6fe');
  P(g, 44, 61, '#ffd458'); P(g, 47, 61, '#ffd458');
  // 门两侧盛开的粉玫瑰攀藤！
  for (const rx of [34, 57]) {
    for (let y = 50; y <= 72; y += 5) {
      ellFill(g, rx, y, 2.4, 2.2, '#429452');
      if (!winter && y % 10 === 0) { R(g, rx - 1, y - 1, 2, 2, '#ff7ca8'); P(g, rx, y - 1, '#ffd8e8'); }
    }
  }
  R(g, 33, 76, 26, 3, '#ded4da'); R(g, 33, 76, 26, 1, '#f4eef2');
  const o = outlined(c);
  o.ax = 47; o.ay = 78;
  o.lights = [
    { x: -36, y: -34, w: 26, h: 20 },
    { x: 10,  y: -34, w: 26, h: 20 },
    { x: -18, y: -62, w: 36, h: 18 },
  ];
  return o;
};

// 3c) 海风木屋咖啡馆（82x74）：海蓝鳞瓦坡顶 + 小石烟囱 + 咖啡杯木挂牌 + 蓝白波浪遮阳篷 + 绣球花窗台 + 观海原木露台！
ArtContent.makeSeasideCafe = function (winter) {
  const W = 82, H = 74, c = U.canvas(W, H), g = c.ctx;
  // 右后方暖石小烟囱
  R(g, 60, 2, 10, 14, '#d8c4b8'); R(g, 60, 2, 3, 14, '#f0e2d8'); R(g, 59, 1, 12, 3, '#a88c82');
  // 地中海蓝鳞瓦双坡屋顶（y = 6..26）
  for (let y = 6; y < 26; y++) {
    const inset = Math.max(0, Math.round((26 - y) * 0.45));
    for (let x = 4 + inset; x < W - 4 - inset; x++) {
      let col;
      if (winter && y < 18) {
        col = y < 12 ? '#f6fbff' : '#d6e8f8';
      } else {
        const sh = (y % 4 === 0) && ((x + (y >> 2) * 3) % 5 === 0);
        col = y < 12 ? (sh ? '#7abce8' : '#64a8dc') : (sh ? '#427cb4' : '#5290c8');
      }
      P(g, x, y, col);
    }
  }
  R(g, 2, 25, W - 4, 3, winter ? '#ffffff' : '#f6f2fa');
  R(g, 3, 27, W - 6, 2, '#3a6c9e');
  // 屋顶优雅咖啡杯木招牌（带暖白小蒸汽）
  R(g, 29, 7, 24, 15, '#7a4a2b'); R(g, 30, 8, 22, 13, '#362d3e'); R(g, 31, 9, 20, 11, '#463b52');
  R(g, 36, 13, 9, 5, '#ffe09c'); R(g, 45, 14, 2, 3, '#ffe09c'); R(g, 35, 18, 11, 1, '#fff6dc');
  P(g, 38, 11, '#fff6d8'); P(g, 41, 10, '#fff6d8');

  // 奶油白横向木板墙身 + 海风浅蓝下护墙板（与室内墙壁/浅蓝护墙板完全一致！）
  R(g, 7, 29, W - 14, 32, '#fff5e8');
  for (let y = 33; y < 52; y += 4) R(g, 7, y, W - 14, 1, '#ead8c4');
  R(g, 7, 51, W - 14, 10, '#7cb2d6'); R(g, 7, 51, W - 14, 1, '#a8d4f0');

  // 蓝白度假条纹波浪遮阳篷（y = 29..39）+ 遮阳篷投影
  R(g, 6, 40, W - 12, 2, 'rgba(60,40,65,0.22)');
  for (let x = 5; x < W - 5; x++) {
    const stripe = Math.floor((x - 5) / 6) % 2 === 0;
    R(g, x, 29, 1, 9, stripe ? '#58a2e2' : '#ffffff');
    const sc = (x - 5) % 6;
    if (sc >= 1 && sc <= 4) R(g, x, 38, 1, 2, stripe ? '#3e7eb8' : '#e0d8d2');
  }
  // 左侧大观海咖啡展示窗（暖黄灯光 + 吊灯 + 甜品塔 + 绣球花窗台！）
  R(g, 12, 42, 30, 16, '#7a4a2b'); R(g, 14, 44, 26, 12, '#96d0ee');
  R(g, 14, 44, 26, 4, '#ffdca0'); // 室内暖吊灯光晕
  R(g, 20, 44, 1, 3, '#5a3a2c'); R(g, 19, 47, 3, 2, '#ffe88a');
  R(g, 32, 44, 1, 3, '#5a3a2c'); R(g, 31, 47, 3, 2, '#ffe88a');
  // 窗台精致甜品 & 海蓝绣球花箱
  R(g, 18, 52, 4, 3, '#ff80a0'); R(g, 25, 52, 4, 3, '#ffd868'); R(g, 32, 52, 4, 3, '#f4a26c');
  R(g, 11, 57, 32, 4, '#a86b3d'); R(g, 11, 57, 32, 1, '#d99e66');
  for (const [hx, col] of [[15, '#76b8f8'], [21, '#ffb0cc'], [27, '#76b8f8'], [33, '#c8a4ff'], [38, '#76b8f8']]) {
    ellFill(g, hx, 58, 2.5, 2, '#4ea25a'); if (!winter) R(g, hx - 1, 56, 3, 2, col);
  }
  // 右侧原木半玻咖啡店门 + 「OPEN」小木牌 + 门廊灯
  R(g, 50, 42, 18, 20, '#8a5430'); R(g, 52, 44, 14, 10, '#a8def6');
  R(g, 56, 48, 6, 3, '#fff6e6'); P(g, 58, 49, '#d8586c'); // OPEN 小牌
  P(g, 65, 54, '#ffd458');
  R(g, 45, 44, 3, 4, '#ffe68c'); // 门边暖灯
  // 观海蜜糖原木露台 + 栏杆（与室内蜜糖木地板色系 1:1 统一！）
  R(g, 3, 62, W - 6, 9, '#cc925a'); R(g, 3, 62, W - 6, 2, '#eab984'); R(g, 3, 70, W - 6, 2, '#8a5a3c');
  for (let x = 7; x < W - 7; x += 8) R(g, x, 64, 1, 6, '#a46e40');
  // 露台石阶入口
  R(g, 51, 69, 16, 4, '#e6b880'); R(g, 51, 71, 16, 2, '#a87042');
  const o = outlined(c);
  o.ax = 41; o.ay = 72;
  o.lights = [
    { x: -27, y: -26, w: 26, h: 12 },
    { x: 11,  y: -26, w: 14, h: 10 },
    { x: 4,   y: -27, w: 4,  h: 5, round: true },
  ];
  return o;
};

// 3d) 樱林山丘天文观星台（70x84）：青铜蓝穹顶 + 金星赤道带 + 伸出黄铜大望远镜 + 奶油雕石圆柱塔 + 星月圆窗！
ArtContent.makeObservatory = function (winter) {
  const W = 70, H = 84, c = U.canvas(W, H), g = c.ctx;
  const cx = 35;
  // 顶部小风向金星标
  P(g, cx, 2, '#fff4a8'); R(g, cx, 3, 1, 4, '#e2b254');
  // 青铜蓝曲面天文穹顶（带立体柱面光影与弯曲黄铜肋条！）
  for (let y = 7; y < 40; y++) {
    const p = (y - 7) / 33;
    const hw = Math.round(5 + Math.sin(p * Math.PI * 0.5) * 25);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const s = (x - cx) / Math.max(1, hw);
      let col;
      if (winter && y < 22) {
        col = s < 0 ? '#f4faff' : '#cfe2f6';
      } else {
        col = s < -0.35 ? '#7cb6e4' : s < 0.15 ? '#528cc0' : s < 0.55 ? '#3e70a4' : '#2c5482';
      }
      // 穹顶垂直黄铜弧肋
      if (Math.abs(Math.abs(s) - 0.52) < 0.05) col = '#c89a44';
      P(g, x, y, col);
    }
  }
  // 穹顶观测天窗缝 + 伸向星空的巨型黄铜折射望远镜（与室内望远镜 1:1 呼应！）
  R(g, cx - 5, 9, 10, 29, '#1b2244'); R(g, cx - 4, 10, 8, 27, '#26305c');
  for (let i = 0; i < 18; i++) {
    const tx = cx - 2 + i, ty = 22 - Math.floor(i * 0.68);
    R(g, tx, ty, 5, 5, '#9a6e22');
    R(g, tx + 1, ty + 1, 3, 3, '#e8bc58');
    P(g, tx + 1, ty + 1, '#fff6b8');
  }
  // 华贵黄铜星芒赤道饰带（与室内穹顶铜环完全统一！）
  R(g, 6, 39, 58, 5, '#b88636'); R(g, 6, 39, 58, 2, '#f0c868');
  for (let x = 10; x < 62; x += 6) P(g, x, 41, '#fff6c4');

  // 奶油雕石圆柱塔身（y = 44..79）
  R(g, 9, 44, 52, 35, '#efe6e0');
  R(g, 9, 44, 8, 35, '#ffffff'); R(g, 53, 44, 8, 35, '#ccc0c4');
  for (let y = 50; y < 78; y += 7) R(g, 9, y, 52, 1, 'rgba(140,126,142,0.28)');
  // 两侧黄铜框星月圆窗（与室内北墙双圆窗一致！）
  for (const wx of [19, 51]) {
    ellFill(g, wx, 56, 5.2, 5.2, '#b8883a'); ellFill(g, wx, 56, 3.8, 3.8, '#283664');
    ellFill(g, wx, 56, 3.0, 3.0, '#8ecaf4');
    R(g, wx - 3, 56, 7, 1, '#b8883a'); R(g, wx, 53, 1, 7, '#b8883a');
  }
  // 中央拱门 + 门楣星盘金饰 + 两侧星光门灯
  ellFill(g, cx, 65, 8, 6, '#5a3a2c');
  R(g, cx - 8, 65, 16, 14, '#7a4e36'); R(g, cx - 6, 66, 12, 13, '#9e6844');
  P(g, cx, 61, '#ffe478'); P(g, cx - 2, 62, '#ffd458'); P(g, cx + 2, 62, '#ffd458'); // 门楣三星徽
  R(g, cx - 1, 66, 2, 13, '#5a3a2c');
  R(g, cx - 12, 66, 2, 4, '#aee8ff'); R(g, cx + 10, 66, 2, 4, '#aee8ff'); // 星晶门灯
  // 弧形石底座与台阶
  R(g, 6, 78, 58, 4, '#bfb4c4'); R(g, 6, 78, 58, 1, '#ece4ee');
  R(g, cx - 10, 80, 20, 3, '#ded4e0');
  const o = outlined(c);
  o.ax = 36; o.ay = 82;
  o.lights = [
    { x: -19, y: -29, w: 6, h: 6, round: true },
    { x: 13,  y: -29, w: 6, h: 6, round: true },
    { x: -5,  y: -70, w: 10, h: 26 },
  ];
  return o;
};

// 3e) 星湖古典双檐飞角凉亭（62x68）：金莲宝顶 + 青碧琉璃双层翘角飞檐 + 朱红亭柱 + 暖红宫灯 + 美人靠 + 汉白玉台基！
ArtContent.makeLakePavilion = function (winter) {
  const W = 62, H = 68, c = U.canvas(W, H), g = c.ctx;
  const cx = 31;
  // 攒尖鎏金宝顶
  P(g, cx, 1, '#fff6b8'); ellFill(g, cx, 4, 2.5, 2.5, '#ffd452'); R(g, cx - 2, 6, 4, 2, '#c88c34');
  // 上层小飞檐（y = 8..18）
  for (let y = 8; y < 18; y++) {
    const p = (y - 8) / 10;
    const hw = Math.round(3 + Math.pow(p, 0.85) * 15);
    const col = winter && y < 15 ? '#eef6ff' : (y % 2 === 0 ? '#4c7e92' : '#386478');
    R(g, cx - hw, y, hw * 2, 1, col);
    if (!winter) R(g, cx - hw, y, 3, 1, '#78aab8');
  }
  R(g, cx - 19, 16, 4, 2, '#ffd458'); R(g, cx + 15, 16, 4, 2, '#ffd458');
  R(g, cx - 14, 18, 28, 3, '#b83c4c'); // 上层朱红短额枋
  // 下层宽阔青碧琉璃飞檐翘角（y = 20..33）
  for (let y = 20; y < 33; y++) {
    const p = (y - 20) / 13;
    const hw = Math.round(13 + Math.pow(p, 0.88) * 16);
    for (let x = cx - hw; x <= cx + hw; x++) {
      let col;
      if (winter && y < 29) col = y < 25 ? '#f6fbff' : '#d6e8f6';
      else col = ((x % 4 === 0) ? '#2e5466' : (x < cx - hw + 6 ? '#76aab8' : (y % 3 === 0 ? '#508498' : '#3a667a')));
      P(g, x, y, col);
    }
  }
  // 鎏金翘角翼尖 & 雕花朱红横梁额枋（与凉亭全景顶部飞檐完全一致！）
  R(g, 1, 30, 5, 2, '#ffd458'); P(g, 1, 29, '#fff2a0');
  R(g, W - 6, 30, 5, 2, '#ffd458'); P(g, W - 2, 29, '#fff2a0');
  R(g, 6, 33, 50, 4, '#b83c4c'); R(g, 6, 34, 50, 1, '#ffd468'); // 鎏金纹饰横枋
  // 四根朱红漆亭柱 + 柱础石鼓
  for (const px of [10, 22, 37, 49]) {
    R(g, px, 37, 3, 21, '#b83c4c'); R(g, px, 37, 1, 21, '#e86e7c');
    R(g, px - 1, 56, 5, 2, '#e2dae4'); // 柱础
  }
  // 檐下两盏温暖宫灯（带金顶与红流苏，与全景双红灯笼 1:1 统一！）
  for (const lx of [16, 45]) {
    R(g, lx, 36, 1, 2, '#4a2a30');
    R(g, lx - 2, 38, 5, 1, '#ffd458');
    R(g, lx - 2, 39, 5, 5, '#ec4e58'); R(g, lx - 1, 40, 3, 3, '#ffe694');
    R(g, lx - 2, 44, 5, 1, '#ffd458');
    R(g, lx, 45, 1, 2, '#ff7278');
  }
  // 雕花朱红美人靠栏杆（中留通行口）
  R(g, 10, 50, 13, 3, '#a43844'); R(g, 10, 50, 13, 1, '#d85c68');
  R(g, 38, 50, 13, 3, '#a43844'); R(g, 38, 50, 13, 1, '#d85c68');
  for (const rx of [13, 17, 21, 41, 45, 49]) R(g, rx, 53, 1, 4, '#8c2c38');
  // 汉白玉双层石台基与中央踏步
  R(g, 6, 58, 50, 5, '#dfd8e0'); R(g, 6, 58, 50, 2, '#f8f4f8');
  R(g, 4, 62, 54, 4, '#bab0bc'); R(g, 4, 62, 54, 1, '#ebe4ec');
  R(g, 24, 60, 14, 6, '#f2ecf2'); R(g, 24, 63, 14, 1, '#c4bac8');
  const o = outlined(c);
  o.ax = 32; o.ay = 66;
  o.lights = [
    { x: -16, y: -27, w: 5, h: 6, round: true },
    { x: 13,  y: -27, w: 5, h: 6, round: true },
  ];
  return o;
};

ArtContent.applySeasonBuildings = function (winter) {
  const key = winter ? 'w' : 'n';
  if (!this.buildingCache[key]) {
    this.buildingCache[key] = {
      clockTower:  this.makeClockTower(winter),
      greenhouse:  this.makeGreenhouse(winter),
      seasideCafe: this.makeSeasideCafe(winter),
      observatory: this.makeObservatory(winter),
      lakePavilion: this.makeLakePavilion(winter),
    };
  }
  Object.assign(Art, this.buildingCache[key]);
};

ArtContent.init = function () {
  this.addMoreCrops();
  // 替换全部 22 种鱼类/海洋/秘洞水产的独立精绘 20x20 贴图！
  for (const f of FISH) {
    if (!f.icon) Art.icons[f.id] = this.makeFishSprite(f.id);
  }
  this.applySeasonBuildings(false);
  // 串联进 Art.setSeason，让 5 座新建筑自动同步冬季落雪屋顶！
  const origSetSeason = Art.setSeason;
  Art.setSeason = function (idx) {
    origSetSeason.call(this, idx);
    ArtContent.applySeasonBuildings(SEASONS[idx % 4].id === 'winter');
  };
};
