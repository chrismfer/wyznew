'use strict';

// Skull Legion Service Worker — Cache de imagens do Drive com renovação sob demanda + 0ms em bundles com hash
// Bypass absoluto (100% intocado) em Google Apps Script, GViz, Mercado Pago e localhost.

const CACHE_NAME = 'skull-store-1798053742083';
const IMAGE_PREFIX = 'skull-store-images-';
const CACHE_IMAGES = IMAGE_PREFIX + 'persistent-v1';
const DAY = 86400000;
const MAX_IMAGE_AGE = 30 * DAY;
const MAX_IMAGES = 256;
const MAX_IMAGE_BYTES = 96 * 1024 * 1024;
const publicGallery = {"https://lh3.googleusercontent.com/d/1t4xdfbpgkh9Mz_vhwfBmyijd646_wqPy":["3d17c8737b1a9e1e4c795907397149472903e3be59873f9b6bbc7b7a02c370a3.png",100,160,200,360,{"bytes":1997536}],"https://lh3.googleusercontent.com/d/1nBlLRnx1Ksm7jYi6PogRmqdlppijK3Hm?v=tmsjp8yd5":["c860bed48ef7dc896dfd142e9b89c7df9cc975483bf61db291a606194f5946c1.jpg",100,160,200,360,{"bytes":171287}],"https://lh3.googleusercontent.com/d/1rKcegtMbl94bl5S2JAl4wIBSs8af7qLc?v=tmsjp90ca":["bc5f4b19bfd2b4da9bf84a12d2f2b8444a128101ec41d15bd817972b0e4d2afe.jpg",100,160,200,360,{"bytes":167971}],"https://lh3.googleusercontent.com/d/1qihwdAnmrXVzGZXK7uo9aaEmYaOOU65V?v=tmsjp92aw":["905f87d5beb2cbea34f077a011c306469fd05201530d1757ba54ad02a48c735b.jpg",100,160,200,360,{"bytes":93482}],"https://lh3.googleusercontent.com/d/1m69ach3BqdNLPvygmrG7rcC86M8tGdj7?v=tmsjp94bs":["dc7df081116c8a182b090e339e931861447f3374bbccfa18827f11211647355e.jpg",100,160,200,360,{"bytes":168547}],"https://lh3.googleusercontent.com/d/1fq9HUIC8dfrXAmphg_p1b4Ld96BdBvae?v=tmsjp96c5":["48f10daabe560ebbf5fb7a6bb8b5554a405b4295fdd24e60635ac7d0bc493a2e.jpg",100,160,200,360,{"bytes":128242}],"https://lh3.googleusercontent.com/d/1_se3JMUP3mwAKePjcbpnzFJLmzOWXFN1?v=tmsjp98a8":["15337ac60cef2a38676208a2dedf2c6cf20d4b82be2ff6ebd996b73b1280963c.jpg",100,160,200,360,{"bytes":123349}],"https://lh3.googleusercontent.com/d/1c-vU2j_ho2ShsjeY3laMNEvVixH3mzom?v=tmsjp9ab3":["5db32d8d0ce8f40040a07047b0f5a4b8e3bdca672c49e04e17192953cf085f08.jpg",100,160,200,360,{"bytes":177214}],"https://lh3.googleusercontent.com/d/1qFgkAzvUMWrNml0utnvF2a3RrWfpvC9I?v=tmsjp9c8n":["b6cffc32aa2eba3aa5e90287941b9ce8b1b6d920b3468870cbe896b3ecc89202.jpg",100,160,200,360,{"bytes":179974}],"https://lh3.googleusercontent.com/d/1ZKRUCXslf9DdiyvjN-1n1U0xq4sLur4X?v=tmsjp9eaa":["8eb104792a873dc4a215bd9688a878587115e348a477d54788b85be0a921e9f2.jpg",100,160,200,360,{"bytes":141237}],"https://lh3.googleusercontent.com/d/113IEvyhwMsxd4iRIb_Nif0IkGKfLiUNk?v=tmsjp9g8q":["42032630ee4c268a22ae03d55d0129339dab37d3e2e5b49795be9f4395b6e385.jpg",100,160,200,360,{"bytes":188809}],"https://lh3.googleusercontent.com/d/15zoGZNyhdjgHlCfR2zaIsLlMDQ2fErp6?v=tmsjp9i82":["7b484689dbb5561d75d71f0aa036a2ca00078c34a47c73ff6b91a9b34584a735.jpg",100,160,200,360,{"bytes":93533}],"https://lh3.googleusercontent.com/d/1JrjQTLV0DNeAsStwjmK6h7ZCzLvN0FEw?v=tmsjp9kan":["81cfa747e4e9c20ccf49bac0f3aed2fbfbcb86248d48863ebc716c81c0489c36.jpg",100,160,200,360,{"bytes":95479}],"https://lh3.googleusercontent.com/d/1PvzGASF8XBKClRT-_XcWhixxBL2-U0N1?v=tmsjp9mfk":["22030696144310da9220197aea4bdc8d323da472e95f1e81227b4626d2abea16.jpg",100,160,200,360,{"bytes":108556}],"https://lh3.googleusercontent.com/d/1I-vnBMLQbKN76d3s7BH9BtrBxpaj2c8S?v=tmsjp9oi2":["73f98f754af4b4533e33c95b2421460eba417f4b0d36a4054a9695180cb8b7f2.jpg",100,160,200,360,{"bytes":169140}],"https://lh3.googleusercontent.com/d/1XU6gw8Zhg9zQHZr6ZZQ008mvoiD2TWPj?v=tmsjp9qlf":["c8118ce696112cb1695b5a7f8ad22303c2fa71ec5f78ace2f494b4909ceba83e.jpg",100,160,200,360,{"bytes":146935}],"https://lh3.googleusercontent.com/d/17cD-zXAW4-d6srvC45KDjhPhgdB3LNLN?v=tmsjp9sp2":["dd1cd7a59c765e30555e2259f4f0492bc4f84332188a89b21dd096f408b29523.jpg",100,160,200,360,{"bytes":202912}],"https://lh3.googleusercontent.com/d/17UyHqLafn647qdIj1wfpnhhGqvewnEGe?v=tmsjp9un3":["9425651b3cbe3ae30f533b96bb912c9a36dd507b33a08e0db1ef6d15799a865f.jpg",100,160,200,360,{"bytes":175324}],"https://lh3.googleusercontent.com/d/1jShph6NNGgu1tD0f0PVRLPWDEHuuFzbO?v=tmsjp9wiw":["518093b1885c543c469bd876a0668516abf4a83e30581ec5e7978d1643003b86.jpg",100,160,200,360,{"bytes":170816}],"https://lh3.googleusercontent.com/d/1om2re2yT_t6FHL7o8VELk0H7K9ifkbEK?v=tmsjp9ykd":["ff178ae68b9797b342b6abaf3bbb83ca4258ce8ba3021dab3f7e2ff05f9835f6.jpg",100,160,200,360,{"bytes":173735}],"https://lh3.googleusercontent.com/d/1q2ptDUuz29-li6oytqzzRQ_AUXZMvh9Y?v=tmsjpa0iy":["9c3eb194810bc78aa5cf60ca4ffde6e9bce942dc48addacca9df9d7a5a42f1e1.jpg",100,160,200,360,{"bytes":171444}],"https://lh3.googleusercontent.com/d/10XHY6OxMfJFju6qNTjdcZ8Ca_nr4-L60?v=tmsjpa2jx":["3fba71011ca685caa79ba6a0986d1bcbb2e4609820eb5ed609347bdeb89cdaef.jpg",100,160,200,360,{"bytes":160688}],"https://lh3.googleusercontent.com/d/17X6q3XTXj-iURGgPMRMTyJng2P26BUVd?v=tmsjpa4l7":["8b2ac63376801d3024d23a8ac3b0e25c4a413e77f44f4c1688f53b3bd5880a1b.jpg",100,160,200,360,{"bytes":126093}],"https://lh3.googleusercontent.com/d/1PTzoKWktsb2OcczCJUJ0rS-eGXzR_bzN?v=tmwo2qshf":["bc4a4ad47787d4b70c119a064e63c5afb6f4bedf407a74056f2db0de0824c8b9.webp",100,160,200,360,{"bytes":98982}],"https://lh3.googleusercontent.com/d/1mrEu2q_Av8QMUuuZ9lop5XDtJ-fsuE5b?v=tmsjp63k1":["7a6a579fa2d82f95fdfd79309c08a669131a74004775f326276974d830eafadf.jpg",100,160,200,360,{"bytes":225635}],"https://lh3.googleusercontent.com/d/1cWA-mxEiLTC61F7j4KMo3tBDmu2Jh0we?v=tmsjp65iq":["42f6a8921a39bb336ba48e81b9ff859c51ca422fb11daf0f89479139542a0e32.jpg",100,160,200,360,{"bytes":141751}],"https://lh3.googleusercontent.com/d/1ErxyiuQQ4bu6bOnc5FDDjqHujQUSansk?v=tmsjp67f7":["fcb34a7cd2e0265ee67013aa1df1778601074e84b51e254b4d2f679dc0455e91.jpg",100,160,200,360,{"bytes":149471}],"https://lh3.googleusercontent.com/d/1nMQ1A_NCLjGvr0SXSaKfGzJFfP34bkq9?v=tmsjp69h4":["a4bb6e5f35912d3f9bb981c882c919a3b0e10177fe894d9142864f44dafb3175.jpg",100,160,200,360,{"bytes":149757}],"https://lh3.googleusercontent.com/d/13Ss6pZNzT1Xgngq4xKtRegIi5jq8FleF?v=tmsjp6bdt":["7236a39b903602c5c903852783140192c8b3c8627e82c601012752ad9b05fc2b.jpg",100,160,200,360,{"bytes":94363}],"https://lh3.googleusercontent.com/d/16rUAC9tCmDBIIkO8QzFgbhPyRbfxhay6?v=tmsjp6dau":["8159a3d77675d9b40a3b2ba8d3e3e8032f2aac14848a44ff605d37d4721e9b87.jpg",100,160,200,360,{"bytes":81467}],"https://lh3.googleusercontent.com/d/1w2JxNLL0i4jiING7JbaekQDaDJmR_FyJ?v=tmsjp6faw":["a3499ac4e6c1daad21616da8df1c1a1e9fb39461c8b37c8ff2d7d336852cebfe.jpg",100,160,200,360,{"bytes":88754}],"https://lh3.googleusercontent.com/d/1lCzgFBxRqJIv1uegd-BSjTom3xCgR344?v=tmsjp6gw8":["950719814acd2196529b51d214783082575e7540fec7a1b36f60fef4c0fbe5cf.jpg",100,160,200,360,{"bytes":87716}],"https://lh3.googleusercontent.com/d/1cnqWv340KV90--sshWmxLyVBfjC7fBOz?v=tmsjp6ik6":["539ab651333059ca6669b30412af27d250a768f691815e4fb43b039c0aa5f6dc.jpg",100,160,200,360,{"bytes":65979}],"https://lh3.googleusercontent.com/d/1hiWAm49w7KNKJuFmZyqOaukeofbpxAtH?v=tmsjp6kk1":["fef309a50948706f1dc5fade55b08868beb19d929dd0477ccb7c03903dcdd493.jpg",100,160,200,360,{"bytes":213706}],"https://lh3.googleusercontent.com/d/1PKDYuVWe0vpszoZ9H-qlFEHaPU9b5c2t?v=tmsjp6muj":["cbdec93727e44489f8599891510d0d2caaa769f89dab34a75fae34e2e9e18515.jpg",100,160,200,360,{"bytes":130276}],"https://lh3.googleusercontent.com/d/1Lah4yjPdqZ5xwLBHNR5XCXZwV3C-1J7i?v=tmsjp6ov2":["40af1023bb5cd258146d202b038dd13740e3aa3156c9658b7111a944e18f877d.jpg",100,160,200,360,{"bytes":65487}],"https://lh3.googleusercontent.com/d/1DArG4ZAGAoaBSwujT2w-AWykXyZfaW6_?v=tmsjp6r1b":["fef3f62ef00955eb547a78c2405ba63c7dcd739a4adb8e92f0b32a5a104d3486.jpg",100,160,200,360,{"bytes":138542}],"https://lh3.googleusercontent.com/d/1NODy20HR8YYLaBJ6P8r94yTiZfX7Jc3i?v=tmsjp6t22":["7334db923c406bafd2a4cfc134243399e422d5e9db3b8d066d6fa6823b9ad200.jpg",100,160,200,360,{"bytes":158839}],"https://lh3.googleusercontent.com/d/1H6eNLnEB6X65rrdr1XEBlNVC49FhhCDT?v=tmsjp6v3z":["eebc63e289d33932eeee939ac22f9cf6b4725cb2c2ff1bc36141a4d3cf9b5255.jpg",100,160,200,360,{"bytes":139939}],"https://lh3.googleusercontent.com/d/17lt7RYUf8McOlT9e8zrCSW-e_RmV8xiI?v=tmsjp6x4u":["9210bf9a0f8ffb6d5a84741be002c4b0f721fda112fa9a2c438f68ec6619fd6d.jpg",100,160,200,360,{"bytes":130322}],"https://lh3.googleusercontent.com/d/1V5xRN_m5f03kZkFUhEhcM7xo6erIUpAL?v=tmsjp6z4e":["9de46c8ef71528e1e755ce179c60721cb5a0a0c213874f61f806347bbaf465a4.jpg",100,160,200,360,{"bytes":100298}],"https://lh3.googleusercontent.com/d/1ryq_stTjPQgjkqYX_yAWFhICk6GIkv6l?v=tmxzmcedn":["806ef93e7089beefb79a85a22bafa808edcdd7b073d251bfeaf122da1c1f8340.webp",100,160,200,360,{"bytes":148126}],"https://lh3.googleusercontent.com/d/1v5Wrv3l_lBSYkA97p2St_GELm6OjNGBB?v=tmsjp743d":["465a2bb492638f5464dc7c056ec125b2c47cadb8ef652b3fbec065034457f126.jpg",100,160,200,360,{"bytes":146611}],"https://lh3.googleusercontent.com/d/1KhBsNh-t5zOQtzgewaPje6profX61xf8?v=tmsjp761u":["5b56f7331e9dc7e6eb17346dcc307f28ade986a27192ea08c5952e83e2282170.jpg",100,160,200,360,{"bytes":152924}],"https://lh3.googleusercontent.com/d/123NJ4GgS8P_mK3mkAS06km7RPWUYl-Xv?v=tmsjp784l":["6b749364e7750d34d0f4e25fed8e0b0f01e614f2f269d0ad4acb866a2b08e685.jpg",100,160,200,360,{"bytes":150615}],"https://lh3.googleusercontent.com/d/1OOEqaAJ34e0b3BDtUHu12BqvaLDJiWcG?v=tmsjp7a0j":["c2e893ddab831b138d0f100216ec2a722d1e2f8cf13fa7f3c04c09d24c536775.jpg",100,160,200,360,{"bytes":95088}],"https://lh3.googleusercontent.com/d/1LyA2NXCaKclCHGd-LXYolbS3fv_7pUIQ?v=tmsjp7c1h":["2ce0c76a45b0148fb788f032bf8f66a873c6a1bfe5243bf647a097966717a436.jpg",100,160,200,360,{"bytes":81755}],"https://lh3.googleusercontent.com/d/1CgbTuuzfWNw6UwaXLgDLXIRHBEYCMdbO?v=tmsjp7e01":["bb5f2c1b68fd5cc18d90adfdca3279383010bbccd950275aa4f6fea597b9e72b.jpg",100,160,200,360,{"bytes":89011}],"https://lh3.googleusercontent.com/d/1FS20Q-n7P11aT9J57N3Qf1fvesWLX1Gk?v=tmsjp7fgo":["7d44fe36a4fb5a0073f6f1623e659689108838c8118352576cec572e370c3dee.jpg",100,160,200,360,{"bytes":88134}],"https://lh3.googleusercontent.com/d/1FijojFjRJAuv6NfdMY-Tq9sBfIY42nwk?v=tmsjp7h4v":["d4e9cf07740b045c08b29a361f0e9f5c6064eb61a657455eb922d2427585ac76.jpg",100,160,200,360,{"bytes":66383}],"https://lh3.googleusercontent.com/d/1gH1pPzVXVf-iw2gzxkN0G_yAN2zvt0lq?v=tmsjp7izz":["b8ec8522c386823a348e3731951c76c3f2a814feb2ab6e652c373e79d6495886.jpg",100,160,200,360,{"bytes":213534}],"https://lh3.googleusercontent.com/d/19eLN8CVW_yhal4-Niu7-OEkHfnxR0rgZ?v=tmsjp7ky7":["8442537b4595a7a173a41c3fcd64655f961f6b16d9389a8f229108623a3a8fff.jpg",100,160,200,360,{"bytes":130787}],"https://lh3.googleusercontent.com/d/1snKgMbj0Ngd7Qaq6_bw3W2zwXluAMFjN?v=tmsjp7mzz":["a438ccf21371ec142332d1271c98445219650b02a3750dd4913601c85d659bbf.jpg",100,160,200,360,{"bytes":65519}],"https://lh3.googleusercontent.com/d/1F6f0LPyckASRKDrdlMhW9vPziC_ShgWm?v=tmsjp7oyy":["6f5f9b42155f3ab66153e12ef5e2a7d9da938db8b409babb312f297da894bf01.jpg",100,160,200,360,{"bytes":140372}],"https://lh3.googleusercontent.com/d/1y1CmIL07N1fNrev1tgPSDDYLlR0jrVkg?v=tmsjp7qso":["d8f3a36b6d48d643f60e829b678c3864de2978e2d072174db1aababd6fe3746d.jpg",100,160,200,360,{"bytes":163367}],"https://lh3.googleusercontent.com/d/1OjFQWwqctvXA47iINQaOjL2k9j_iuaq2?v=tmsjp7spt":["1b6c1bf672588052c67a1d1c3847e7fd5c0ab6615325e5ebe95c13f09f00d3df.jpg",100,160,200,360,{"bytes":140642}],"https://lh3.googleusercontent.com/d/1BABK5vd3oSEOWpJaVNCxSe4L_XdWqIt1?v=tmsjp7umb":["7006c4f3003d7c3fd68238fe1a086ad702ba061b30cd7fe0b5892f7e29124101.jpg",100,160,200,360,{"bytes":131139}],"https://lh3.googleusercontent.com/d/1D3AANRzD3R9Q_n6TqYPNYrH5YenptIeU?v=tmsjp7wha":["e27c01334c43dff90b3a0f453b69e2c86b346a59dc7a758d9ae9d5d175864c50.jpg",100,160,200,360,{"bytes":103444}],"https://lh3.googleusercontent.com/d/11GAQp6jswfFzIDCLy2TsVQ8oJ9GQHPCA?v=tmsjp81be":["9d1922fa5c97d943e50e80f00ba3781136ebd12f234ee65ad647bda74b87c968.jpg",100,160,200,360,{"bytes":138178}],"https://lh3.googleusercontent.com/d/1gOzNYuOuMzosYQ-TMSHiJJqH5m45RErf?v=tmsjp7z9j":["d9829f62273a58a368f55ecbaaf89e297d5af2b2a675443ecbf5c8e37979e720.jpg",100,160,200,360,{"bytes":142144}],"https://lh3.googleusercontent.com/d/1g00XNRid0kzhnUnqucMwJ0BCUsWnfrHD?v=tmsjp83ez":["48271c7fb28f32b7bbd3645bf5a0d454b7287ccd7ddcd7ba5c755ef0cc11da36.jpg",100,160,200,360,{"bytes":137934}],"https://lh3.googleusercontent.com/d/1zThHw8M_OXPBwkwFvpkuhUwXb8vvoptM?v=tmsjp85ft":["1e74dae826b95bd6fd4b0f1d8291cf44efea1eb5b77610108fb18f7472bf85ba.jpg",100,160,200,360,{"bytes":147927}],"https://lh3.googleusercontent.com/d/18UMaPIu4MlmOkHzLif7z5rQiqygmicsF?v=tmsjp87ik":["2ce0c76a45b0148fb788f032bf8f66a873c6a1bfe5243bf647a097966717a436.jpg",100,160,200,360,{"bytes":81755}],"https://lh3.googleusercontent.com/d/1cLYzJG_J1h-LMVv_73RqoLU_s9GQuZUq?v=tmsjp89f6":["bb5f2c1b68fd5cc18d90adfdca3279383010bbccd950275aa4f6fea597b9e72b.jpg",100,160,200,360,{"bytes":89011}],"https://lh3.googleusercontent.com/d/1MgX5W6IvBgBhlJOsflRg_hIZ3fkCEsW9?v=tmsjp8b2c":["7d44fe36a4fb5a0073f6f1623e659689108838c8118352576cec572e370c3dee.jpg",100,160,200,360,{"bytes":88134}],"https://lh3.googleusercontent.com/d/1DB-MlZO1Aa7YWIdY0zML7Jgx4bhVyz2E?v=tmsjp8ct9":["ffb8f6c79336a9616ec9934de351f217d3489310d42210fa4767bfd3ef86727a.jpg",100,160,200,360,{"bytes":67831}],"https://lh3.googleusercontent.com/d/1buX3dEOF2dIj4IpksRo9hE_akdbMpYtR?v=tmsjp8eu7":["508b3e206cf04832188bd204262a471a8cf8da11f0f805af0603db0494cd1a1b.jpg",100,160,200,360,{"bytes":264025}],"https://lh3.googleusercontent.com/d/1U7r46bgbqrx2YNelfI5ajFuJBtRl6XDU?v=tmsjp8gwu":["f309ff5b7b9a7beae908c9613e79c809de608c227891076f94c464468bfc729e.jpg",100,160,200,360,{"bytes":227976}],"https://lh3.googleusercontent.com/d/18VMhyZ0gQWaF6I4O0yL7ed62FtmeqYlT?v=tmsjp8ix7":["0029cea169809109614f3a41060b4fa896665a6b4b6324b141598435f980cb4a.jpg",100,160,200,360,{"bytes":129457}],"https://lh3.googleusercontent.com/d/1nrjMr28_UIIFOmuiQZl-zf_ir2gQQRR6?v=tmsjp8l1w":["71d3b6463b97d8a8fe3f040108dc170a2f2230a2f3300acfb12a9f9a11adc887.jpg",100,160,200,360,{"bytes":148679}],"https://lh3.googleusercontent.com/d/1GfnuASWw-sxZfxz_kNPcaBWOE3gPRyvT?v=tmsjp8n8k":["1ecd3d5f5f208a2648c12b371e0e2a0bb5647ce8dfb7811fa38717c26775817b.jpg",100,160,200,360,{"bytes":110957}],"https://lh3.googleusercontent.com/d/13QcuUU4EVnZgTNlnar4hEar94dKqcyFr?v=tmsjp8p82":["7edd88de3f7e4aef72981ff05823996f3b6bd5fa33bb2d07f70dc4b2c82b816f.jpg",100,160,200,360,{"bytes":118575}],"https://lh3.googleusercontent.com/d/1j2Ma-uxlsEVmjctg-p_jUBTIpjFlBomN?v=tmsjp8r94":["ed9ad92f5771ec3554ceb7000e9e7214e6bd66db028b4cc28a8f507debb52537.jpg",100,160,200,360,{"bytes":98214}],"https://lh3.googleusercontent.com/d/1i9_Ye_DGQQfa0W7h_-a2rDwB7kAzbunh?v=tmsjp8t6w":["a438ccf21371ec142332d1271c98445219650b02a3750dd4913601c85d659bbf.jpg",100,160,200,360,{"bytes":65519}],"https://lh3.googleusercontent.com/d/1GHnTHtDYb0ihRXCLOo-FootvYvO3-M7U?v=tmsjp8vb6":["bc4b5d9b5358e630cd3290719423d3a2974667d188264bebc31d75fef6e65388.jpg",100,160,200,360,{"bytes":94597}],"https://lh3.googleusercontent.com/d/1ft_oCXMuPZvPTHU2ysPYq-I-8AuQYwml?v=tmwo2o0q1":["9cb0acbdcaf399d7495e4e7187b30564a3fa08064d5c1a676c33c591b58637a0.webp",100,160,200,360,{"bytes":87330}],"https://lh3.googleusercontent.com/d/1Qv2ZIysqWLxs7_ZRSIycYSe7qJ0frDQM?v=tmsjp58wi":["2a8fadec6356b017986c1e5e8262063e907228b1c187862d7c458f4465382f4f.jpg",100,160,200,360,{"bytes":101219}],"https://lh3.googleusercontent.com/d/1klyPFPbL-3A48PhxaikPCA9KQLoa6z61?v=tmsjp5b6e":["c3440708294f2afdbc07522a27bf66c72e91e44a9b829c7c303b4f7a6f408dec.jpg",100,160,200,360,{"bytes":107741}],"https://lh3.googleusercontent.com/d/1JqvMm0NYurFr5o_W2wqqyVvn5CvK5qy-?v=tmsjp5d9q":["9a8a409cf3b1dc2e82a1caaa73bec43b99f06e5e9637e9d6fe2f2120c7af7611.jpg",100,160,200,360,{"bytes":126145}],"https://lh3.googleusercontent.com/d/1oXlHDsP-_jP2pGUOK_SHRwjsd5eb4i1w?v=tmsjp5f69":["75f636ea91ffb76b01af1b1aaba189b39f8a08fda927251782f0dca57592e2a2.jpg",100,160,200,360,{"bytes":19064}],"https://lh3.googleusercontent.com/d/1WeSCKDU2uvcZXbZ4shzbgt_KIELgA0q0?v=tmsjp5grn":["7db5af79d606ac73ec3efd01b53a7adfbacb96219f84e5db47e224e61a49581c.jpg",100,160,200,360,{"bytes":77285}],"https://lh3.googleusercontent.com/d/1KFBZE04To_t4MqQ1wEcPOCeHQD5O4vPM?v=tmsjp5iqi":["e1c9a610623e52c6f138cae69b678395a3f2ef95946c35427a2bd1fe33d6a213.jpg",100,160,200,360,{"bytes":121794}],"https://lh3.googleusercontent.com/d/118Wwu_7a-i6fJayyRWN-2JoXyhxmUMXt?v=tmsjp5kqz":["d84fd4629f097e26b4cb476885eade2f8eee00fb146e8f2de842f8e70e80231e.jpg",100,160,200,360,{"bytes":81290}],"https://lh3.googleusercontent.com/d/1Lj_dffVwH7oMYvLPw2swD3kTnQ7Hi3Vq?v=tmsjp5mmj":["06ea2fb7434d6e65b0e1c5446dd2d7981e2991385fef6d5de85978140cf0ce00.jpg",100,160,200,360,{"bytes":106807}],"https://lh3.googleusercontent.com/d/19UO81ESevs5HDo_Yx54kEyZwY9Nqa5rz?v=tmsjp5onq":["a9e2ec8ebe1d329e361644778e4bf0212da8cb54dcda7c4e260b15375fb89a82.jpg",100,160,200,360,{"bytes":102803}],"https://lh3.googleusercontent.com/d/1GVgsANDMeEYbV1vFw5YFu-qvhCR7D8cl?v=tmsjp5qsi":["c4414070efc8163df829b4affcccdc3e772f4b5639b7f77f31339c9d8c0abbdd.jpg",100,160,200,360,{"bytes":97212}],"https://lh3.googleusercontent.com/d/1Mdqgvh4uBscjYy1t0KoTieaCsxaDeCs_?v=tmsjp5sq5":["a434389043a73ad069f1bf2996b86f0796a5789fb052e4cd1befed765d09ee92.jpg",100,160,200,360,{"bytes":118341}],"https://lh3.googleusercontent.com/d/1ULzHTcddN7jXeOmhZo5WOF6vkzxb5YFu?v=tmsjp5v0a":["ca4b4a62110efb5d4ee571b26b9961d62f20ad80c91636da2489af4d7ed9f8dc.jpg",100,160,200,360,{"bytes":115132}],"https://lh3.googleusercontent.com/d/1LvCF23-hU2BjweDChNxRzRS_y-Cih65I?v=tmsjp5woj":["2c2f06e65cede0aa109a7bfa6f83c112bf46d69879c666c024d0aaa1671b92c0.jpg",100,160,200,360,{"bytes":137475}],"https://lh3.googleusercontent.com/d/17JrX0zt7obWv94W-Khj520yEsAgxAM1m?v=tmsjp5yjj":["16297f7d0d9c3397e4733119b22b5e8891d1187edc8c562d8a8e195c1e2e4613.jpg",100,160,200,360,{"bytes":115005}],"https://lh3.googleusercontent.com/d/11cO7IJKKWlTAc8oH1hqfEUgjJGJq8Vu7?v=tmsjp60m5":["be837ddf17c78dee7cea4cd38b0b64d75b9e78d523cec13048faa4e691f61e95.jpg",100,160,200,360,{"bytes":123553}],"https://lh3.googleusercontent.com/d/1YiVzro1NL8DD91Fvm2YvnCkSBQKou7ea?v=tmsjp4m9h":["77445b5a49e031173ee16260c0e0cb44d56de5c23090941d7b7699ca0c3f3dad.jpg",100,160,200,360,{"bytes":204835}],"https://lh3.googleusercontent.com/d/1h3s0SyuVPXgM3CtyJGQ8-G_-CNh4Lph4?v=tmsjp4ojd":["d43e4f45ca4cdda0a1ee8d1deb487ca57d2f89ed19d25c0c66320ffab46f07c7.jpg",100,160,200,360,{"bytes":204332}],"https://lh3.googleusercontent.com/d/1Gmbinf01pHLeVsIsg0hz3mpPolMaMF_V?v=tmsjp4qg3":["47882d8ae05b0cf832dc740c63e9ed226c9e203715dfacee564bdcae9f24c010.jpg",100,160,200,360,{"bytes":209633}],"https://lh3.googleusercontent.com/d/1E0An-Xzpb0bbauFtwbsvyt6vXCX0B6k4?v=tmsjp4sf5":["2fbe55d4f1492a6a27538f4213e05b4d6829fa205ff076c2abd758aa85dccb2e.jpg",100,160,200,360,{"bytes":217631}],"https://lh3.googleusercontent.com/d/1ua1mdZxYfsSH-dLTzsW-v8Ua-oO16lnz?v=tmsjp4uc4":["8925c3311968b3e8812c86d402f8f518ed1df50a8b177c5a3b3c9f6610872426.jpg",100,160,200,360,{"bytes":160012}],"https://lh3.googleusercontent.com/d/1VSVYBP-1wh1npK8iJ6KvYCESu9ltBIdB?v=tmsjp4w9i":["afa0b39804c628606bfd92f6bb2d7456cb3d7f9fa5cb3cde7f9bb49071c7c116.jpg",100,160,200,360,{"bytes":138654}],"https://lh3.googleusercontent.com/d/14i0XIvSjh-lc03Dpu7O6A1iE2LZO7px1?v=tmsjp4y7o":["71e7b37e3a13ca4da41fb1bae7a5b1ab2732a208b6e5c6a18020a067793c51b2.jpg",100,160,200,360,{"bytes":140172}],"https://lh3.googleusercontent.com/d/1djncVAqGiM1thFM1SFnqAGrQM9r8z_CB?v=tmsjp504h":["f27b8dfb3deaeb8c3f5df6e831abde8b9c878c353f76467d0a76f97d27388fb9.jpg",100,160,200,360,{"bytes":81082}],"https://lh3.googleusercontent.com/d/1EXQ3ZkQHSaK6MMwBGqM865bns5Z2eadU?v=tmsjp51zw":["cc6d42c9e49fa8be622a9ba922a82416eba53bae6e2a50a434ff33d45ae5c9b7.jpg",100,160,200,360,{"bytes":108405}],"https://lh3.googleusercontent.com/d/1AlosfdNQeFMDQv1UN5BeXczAQJWv1MC8?v=tmsjp53yd":["735ac86e1972310a837187361222895f9d732e542509f1e9c199eea5900f5add.jpg",100,160,200,360,{"bytes":157069}],"https://lh3.googleusercontent.com/d/1foad-WzsdQiVojEhuSn-k5gFJZn4Pypd?v=tmsjp55ud":["2fce29d573b68ac2b899fe67bf3e940237355391702c7ebd1881da38e3b30488.jpg",100,160,200,360,{"bytes":169163}],"https://lh3.googleusercontent.com/d/15ePprPuYYmgnlDBoGOmZpZ9kL16GyzC0?v=tmsjp3uyb":["0072fe55b3e444dfe800b1a6f3f4dd12c29f65f06e59a94118b55c7ea4188c6c.jpg",100,160,200,360,{"bytes":128142}],"https://lh3.googleusercontent.com/d/1BmVSyz6V2rBN9IuCTwHtMU9J51jUfiUZ?v=tmsjp3wy7":["1bb673a3963fe8ae6b64cdcb17769f4daaa53958f759eee5abf8979f8f687839.jpg",100,160,200,360,{"bytes":154673}],"https://lh3.googleusercontent.com/d/1SABgbgS27uOKJCpWi1JlhRMLWDWkmZ-4?v=tmsjp3ys6":["2004220e8834a3c4e2333515a2f682befa2dac6040357f0a37d1b7c5f0e8385d.jpg",100,160,200,360,{"bytes":157746}],"https://lh3.googleusercontent.com/d/15euNeeZ4ORWZ2rVcJMpDsQcyXKJ047QR?v=tmsjp40y7":["c618a0a69d8eb5eab8f00730812115683ee39bbbabad98453f3b32a446a666eb.jpg",100,160,200,360,{"bytes":164364}],"https://lh3.googleusercontent.com/d/1t6G3gKnUdvKDNLmcZuWAsxAaGHVuA8Fd?v=tmsjp42y9":["8b31d625658325b387131304d8f6d344112ff56e2e5d34bf3b5b8bbe7cb092ce.jpg",100,160,200,360,{"bytes":208227}],"https://lh3.googleusercontent.com/d/1bTEsH_inaFMz8tv1Jtz-oZzfDgJGD0MG?v=tmsjp4504":["3a8d8aef943efd86337443c0327062b1753c097b4a7aa8527dbe4a4e79b9e7b0.jpg",100,160,200,360,{"bytes":206634}],"https://lh3.googleusercontent.com/d/1NqPZPBpldtNq9X52PN_bXQDWnYWh3gfh?v=tmsjp473p":["c53f678bf5c3af91b834acc06d06aaa3882b6378dfc5dd3bdc44d4b80be3f88b.jpg",100,160,200,360,{"bytes":98204}],"https://lh3.googleusercontent.com/d/1c8PM8ft0mOJ8b-6xbhnfAqPKWy--3BVq?v=tmsjp4979":["5b58d4ebea9251a886e656ee6bdb9afd8b4bd1bd707e190d2792fd88cc392cca.jpg",100,160,200,360,{"bytes":105155}],"https://lh3.googleusercontent.com/d/1oqqVWvl7-3OUR-qpvbiWs4x4pL4pLDBb?v=tmsjp4b54":["cede9ed5e0ea23c8cdb9acac1d243bedb9b44b69cb1268044f0c218eded5ebeb.jpg",100,160,200,360,{"bytes":209053}],"https://lh3.googleusercontent.com/d/1pvXd7wJ_zWWkPqbGmgkWqRvgWpcsgVJa?v=tmsjp4d6w":["0ff50baf6ab0a6c3a9b2640cebafab6bc02a8c2cd72c6b1585341750f81b77e8.jpg",100,160,200,360,{"bytes":206927}],"https://lh3.googleusercontent.com/d/1Ew9lMmM5WIAWC9vyPo0wEgkdVEg6zI3d?v=tmsjp4f79":["8f6c063e4c7b4dc5cdde2c62bee226167145ac0cd79d766cf0df2f889b6c7d0a.jpg",100,160,200,360,{"bytes":252854}],"https://lh3.googleusercontent.com/d/1gRng1FDIjjSeffI23JRjXrEbsoXEeiZu?v=tmsjp4h8z":["9de6813bd2a6c4380297b6399a5264a8071b3ebd7c8042900086e4c11d78ad9e.jpg",100,160,200,360,{"bytes":140205}],"https://lh3.googleusercontent.com/d/1ZHB_z1jf9AIvMs06ohMJUdqnX2dML4Wy?v=tmsjp4j4z":["33af9b75e1555796bdd5039918efbe5758b1098d2f2be9088769f9961e07cd67.jpg",100,160,200,360,{"bytes":150452}],"https://lh3.googleusercontent.com/d/16imUUeLWtMglHv1OKsYrCfDh4dIvFqdZ?v=tmsjp2tgv":["4f72442f7c7b15f505ba13f57f94b0c1c16a812d11e589084d54c61b6570367d.jpg",100,160,200,360,{"bytes":113189}],"https://lh3.googleusercontent.com/d/1-x6S5VU4IigvicLkSwnce673FCQzh_qL?v=tmsjp2vim":["6f99d89ae64cb52237d36767f1aca5a922938aa2808a3b1dbe348b8c0badd348.jpg",100,160,200,360,{"bytes":112929}],"https://lh3.googleusercontent.com/d/1ThFRrgIUySQHp0P9LDb8qg6jFXH_ihic?v=tmsjp2xj5":["4afb6ded732fd18aed2f1b5095a09036e784406a28099eb0ff6b3f960baa3a4c.jpg",100,160,200,360,{"bytes":127977}],"https://lh3.googleusercontent.com/d/17Yq05-6QQIyEXVsMdts0OZp0V5NgO7aZ?v=tmsjp2zgj":["40b85bec6dc6cfc82ff033db82869ce84895ad6d0d2b8f7cebb1ea15d0ae44af.jpg",100,160,200,360,{"bytes":160505}],"https://lh3.googleusercontent.com/d/15-a7k0ABHBiyIbRpzlV2Bd_CcFcU8Q_v?v=tmsjp31ka":["bd3d88197c63d4e3c7f1a63f344d0c685ae67004b4822e6702efe35b3d96e1e3.jpg",100,160,200,360,{"bytes":150498}],"https://lh3.googleusercontent.com/d/1Rn6kR699DBXHLQfJ0nYsiW65sRSOWcxr?v=tmsjp33hx":["740b803ab0397e993e88215a2abf9476be69feabed920a24a600d0890c95eae6.jpg",100,160,200,360,{"bytes":158452}],"https://lh3.googleusercontent.com/d/1cOfXt4m4_p_Nv9gvrIS4upiisYPUidn8?v=tmsjp35pp":["7f888d247058c2beeb62b4e74872f46f00ba0e537b79f4376cec01453d82984c.jpg",100,160,200,360,{"bytes":153288}],"https://lh3.googleusercontent.com/d/1tD5heFAhsFbAxedQAIwoPKEbcDn9XB6B?v=tmsjp37oq":["3d08104ad01891eebc30b1eeb5253221ff60bda996d1123d80554aa06ed124db.jpg",100,160,200,360,{"bytes":93808}],"https://lh3.googleusercontent.com/d/1I4cx8gJE1KH2z9UIhdICML08U1vY-tMh?v=tmsjp3a06":["6dd9fd0a11503236fc524d58b93afff6abb648226d53c23dc08a163f83ff8a00.jpg",100,160,200,360,{"bytes":102760}],"https://lh3.googleusercontent.com/d/16UG1fh1Er6R2HEFzHg8phU8p8DQoktRi?v=tmsjp3bym":["0219ec0e96b7fc71c891716ea4e75b79b9fdca329c0da2b87e2493ec8cf4bdb8.jpg",100,160,200,360,{"bytes":90987}],"https://lh3.googleusercontent.com/d/1niIsZUdX-wsZ0GKzltXpE23QiEA9eilz?v=tmsjp3dyc":["27de5c9989b9ddeec57216818069d3c4a3aa3519d2f7a1921d5aaaae2815e74d.jpg",100,160,200,360,{"bytes":120050}],"https://lh3.googleusercontent.com/d/1mwD3Cz1m-pPnCF0I5ZstIAWBV5Ye642x?v=tmsjp3fz1":["b1f9949d3e41b1abad937d33f37d8425b190db3a136738e84849ea9ecc314be6.jpg",100,160,200,360,{"bytes":134657}],"https://lh3.googleusercontent.com/d/1OFoKIhNUarzk2GNc-dZCDtVeV1YPwv6T?v=tmsjp3hyc":["7c6b078afd0a1f5791ae390e258287220a54de037296e2551d042314af05a712.jpg",100,160,200,360,{"bytes":195815}],"https://lh3.googleusercontent.com/d/1KfltbhMnXkp8pqenfpFwahN53WXhS189?v=tmsjp3k2o":["f1f637de1952d7c7def53326a022c4a4fa6220c6c83d267ddd8034367aee3013.jpg",100,160,200,360,{"bytes":164049}],"https://lh3.googleusercontent.com/d/1FjmAwS2lPOpdavJzyxURO9cLjoroq_Nb?v=tmsjp3m09":["f2c25c072c8cadf45f766de7e24d3baea265a7a4aee46cdc583477db4958c0e5.jpg",100,160,200,360,{"bytes":126321}],"https://lh3.googleusercontent.com/d/1Emhtv0BphrwiE4r1AealnK2fRUIrco45?v=tmsjp3nyz":["ef230271b5a0a3e9c4fdcf5f22dfe509a8f80bc502d765e2a00bd4bac4997569.jpg",100,160,200,360,{"bytes":138454}],"https://lh3.googleusercontent.com/d/1gzxCLKaGE1n6IRP3Iztox5Og2qsUPgPn?v=tmsjp3py3":["5ec2c66e21086879a34c12b0ed598c6c8ae79ec37d06370f12c72a30ea6a5bb1.jpg",100,160,200,360,{"bytes":142833}],"https://lh3.googleusercontent.com/d/18WQVechf6hTTdRWVr4-hXxlBZVysC_v1?v=tmsjp3rxs":["9021b8b2b6ff76e932659310731d822095a79b9afe5b32ebd5f828196d26aa27.jpg",100,160,200,360,{"bytes":30427}],"https://lh3.googleusercontent.com/d/1VjeRdXAgiC6LxmTqmxAV5NZIgo_MkbX0?v=tmwo2pm11":["5a82a52f3269f4e1628440fe80eb39285409951e2df2c1607911b25a6673761d.webp",100,160,200,360,{"bytes":79608}],"https://lh3.googleusercontent.com/d/1F8vQKTt2hxF-jzzPEkd-sHl2CM0OAh3V?v=tmsjom572":["b23cacdddf6cb3e7e09c554e2e3a4338fb16ad6b817a7964e235ad3634a8cf8c.jpg",100,160,200,360,{"bytes":66530}],"https://lh3.googleusercontent.com/d/1F1_7zdcfQBWwp0CCnuPj3zYKDhuI_dGw?v=tmsjom7dg":["cf0f40d1afce69671710e9d63aaa372540d1fbb931a2960b895df0c3d02a7bba.jpg",100,160,200,360,{"bytes":105820}],"https://lh3.googleusercontent.com/d/18pCySv38vR3Nfs5ft6Vv6SFos7ow3CEd?v=tmsjom9fm":["aaa8eaf9aa430e5828b74d54d712453359c8500fc7dfa54e30a15ce932fb4023.jpg",100,160,200,360,{"bytes":120854}],"https://lh3.googleusercontent.com/d/1rId4Bd8ozJ5joMJSg6S9jX2dH5x8pHR2?v=tmsjombjw":["8302a237924df464ce060fbf12370eb60c3625c7e42e2c83adef110c0e38b3ff.jpg",100,160,200,360,{"bytes":107871}],"https://lh3.googleusercontent.com/d/10_k09voCzCC2ela-L4M94dyopMq-dXuf?v=tmsjomdki":["95248be20d840a858a23eb55b112d07d1c32678fd028787a7880171daa618cad.jpg",100,160,200,360,{"bytes":93519}],"https://lh3.googleusercontent.com/d/1Q4OimPBut8QG3Lo0-NVVtHZwGLqwvfAd?v=tmsjomfkw":["3bb1ed77b44e7508bd5c782a299a1c336b745dcfb709da8344a96f63c17d28ef.jpg",100,160,200,360,{"bytes":98983}],"https://lh3.googleusercontent.com/d/1es7nUtnMQ7_bxQjbqYXZi6bV5aBlrox5?v=tmsjomhm5":["6730da7317d31df777a792745877d52034035908edde203c9ce82c313de13f08.jpg",100,160,200,360,{"bytes":128470}],"https://lh3.googleusercontent.com/d/1aV2WGeZ-p3s94ad-1VKQ08NPfuXmdcnS?v=tmsjomjm4":["a6edd6f3cb0ce48d373234e8799ad5b8c91341fa1bba3695d665d1ebd0665b76.jpg",100,160,200,360,{"bytes":137222}],"https://lh3.googleusercontent.com/d/1n_8as5CUOLcCw2hbMFmNrGAFE2Hvq17f?v=tmsjoubax":["05568c318ed59453da839e78410b32279fef52603b824c3c7bfbc81f8a89443b.jpg",100,160,200,360,{"bytes":132857}],"https://lh3.googleusercontent.com/d/1O70Pky6GKCJ8QP5INDA5MCt1bgGouP-8?v=tmsjoudb7":["a78eec86d4bf1b68cf7f094feba5fe9ae227cd3b444c7a74df5f4e6971d01081.jpg",100,160,200,360,{"bytes":149618}],"https://lh3.googleusercontent.com/d/1_oMF4vG889BFy7-nkqYJesIjB2Esr9fE?v=tmsjoufg4":["7e06ea162e82ce019fdfa5756d6b684cd6ed673c6f942cd0dfd407152ee45af4.jpg",100,160,200,360,{"bytes":157408}],"https://lh3.googleusercontent.com/d/12jbNtxjsQdPYfy20jZjTxxC-eDVfH5Xf?v=tmsjouhmb":["7437161f53bbd29227d44867912cd5fa287f7dc9999275dd1b9596673ddb9deb.jpg",100,160,200,360,{"bytes":139635}],"https://lh3.googleusercontent.com/d/106vSb0UkaYV03HFfYRqD5zlDpbAwjCSv?v=tmsjoujjb":["fa3f6a4bf5ba52a6b98fe4017fda2cb61be91b83d730142c7f8a1a0df5fce2c3.jpg",100,160,200,360,{"bytes":135315}],"https://lh3.googleusercontent.com/d/1byUEHrD_GybDTpu5emjMLLnX978SKZxg?v=tmsjoulgq":["045b3de8404248254f77d0e9983ff5eb60db05e7a245ecc85d8cf22ad9545088.jpg",100,160,200,360,{"bytes":97845}],"https://lh3.googleusercontent.com/d/1G9NmZVZ4V6aufVZNiPAoirUmvTBh35U5?v=tmsjounje":["919ed011f9123e820a1e083247a8e216e1cc241f0eb35306f9c394ba9d1d4ae7.jpg",100,160,200,360,{"bytes":127629}],"https://lh3.googleusercontent.com/d/1ZNj-KASx5iSVvwNA9U9vT6dAjTMg0uy5?v=tmsjoupiq":["f721ad0b2de3cadca73b9bdfc87e85bef6865d1e7c01057b560c7de6fe45b589.jpg",100,160,200,360,{"bytes":278373}],"https://lh3.googleusercontent.com/d/1-D5FvT3F-MaMEc1UnMeMabWj13hV3Ers?v=tmsjourf4":["f441a675ac9d914b0040b8d7b62ae95bba0132a779a65c15eeb6ab990ae5c55b.jpg",100,160,200,360,{"bytes":136836}],"https://lh3.googleusercontent.com/d/15ySXOj1j4PFUPZCSnYjeqUJJG4GPfJlL?v=tmsjoutgo":["198cc52a931ee5d9082c53f3733cc9640ef360f4092f65d32854c13c87a34df0.jpg",100,160,200,360,{"bytes":139196}],"https://lh3.googleusercontent.com/d/1hKlPaNN8-AR9MMjMQPzs8cGt74dPQo9V?v=tmsjouvcg":["b842a9501c7a0061124762b40725082d37847a9d88386553c6858d62a4d737a0.jpg",100,160,200,360,{"bytes":128929}],"https://lh3.googleusercontent.com/d/1TX2NxsqzWuglnric431EQrc_XyiDciYH?v=tmsjoux7q":["f53598ab6f4422011196554f59396c16e4baa755e6085bf5e3e446b7c08a0c22.jpg",100,160,200,360,{"bytes":121437}],"https://lh3.googleusercontent.com/d/1WXsiFYpEH67tNzOVwZstuHBe5o1fqwVT?v=tmsjouz77":["1f241bb7589ccdba01d8906b7acc9c6995b9e8f0d9e6337bbdcb7d466d623d98.jpg",100,160,200,360,{"bytes":131205}],"https://lh3.googleusercontent.com/d/1bYZijeW-lYO489LFirAXNjrwXsfErmX-?v=tmsjov13o":["54db24cf334bddc33bf406fc64c3a52093ba88ec93d424305353cece3a087c59.jpg",100,160,200,360,{"bytes":124708}],"https://lh3.googleusercontent.com/d/1tz8zczDY7JnkGEvuZt7F7fI4AMajpb9t?v=tmsjov35m":["04719afb445f35cc80ba042c4c9dcd6de7ff7a783c9573d0f037e904cc9f8c4c.jpg",100,160,200,360,{"bytes":134775}],"https://lh3.googleusercontent.com/d/1R_LrsPt-NVWtYOesvoGnS3ZSEswnDH1F?v=tmsjov56l":["b72d466d1b826df04a8bf3dc8bc3eb8a88f2a16187fc813347e5f490e398272d.jpg",100,160,200,360,{"bytes":129739}],"https://lh3.googleusercontent.com/d/1Xyyhfjqf-5tduv1qpIa6r7pd0Vd-MPfc?v=tmsjov7cw":["75fc6701d3467d0df25561f708d1e4939a7a1b312f1f44a04023ca29a11a0440.jpg",100,160,200,360,{"bytes":71422}],"https://lh3.googleusercontent.com/d/1EDEOK0M47ngiIGWsgzUqWfYRPEzYl1iG?v=tmsjov9au":["f17492868a6d203c6bc99e39a2e38edb0170a938be568033be2955a6c1464953.jpg",100,160,200,360,{"bytes":128491}],"https://lh3.googleusercontent.com/d/1AoNbcIgawb7AB0EW9NbF8NIZBj_Tso0S?v=tmsjotc64":["1a90bfbeba037e12e95c8dd2343fd2a8cd1525e2fd2e20112799fe51fea73e9b.jpg",100,160,200,360,{"bytes":139294}],"https://lh3.googleusercontent.com/d/1XGXxmyLXysL3jygCcUjluJ8TL7m9F5Ct?v=tmsjote4l":["75006694ecb876995dc6397baf1cdfb2a18432f1e902d68d5ac14a400f8d3c8e.jpg",100,160,200,360,{"bytes":138619}],"https://lh3.googleusercontent.com/d/1JrOGApNZL4DfHGkEBM-8HKV25TLNRymr?v=tmsjotg6y":["6a7204d98bc6e18ec9d2edf367e8093dfe6f707e453771605940758aea58596d.jpg",100,160,200,360,{"bytes":137865}],"https://lh3.googleusercontent.com/d/1mBIc_f8Tec3noYDddvqHHnlcmjhCrGjC?v=tmsjoti2f":["c07972a956c9c05bda4ceec5a4da7782032eb3afda9d445e87e6713783317317.jpg",100,160,200,360,{"bytes":214784}],"https://lh3.googleusercontent.com/d/1cknDX_E9UO4uwzOX2qq22DS9lWbq31Rf?v=tmsjotkcz":["5d1c5846d6644d54f4e30059d11f4a57e3b52c8886e844077fe82f133cf64700.jpg",100,160,200,360,{"bytes":112051}],"https://lh3.googleusercontent.com/d/1CBU4F2pBTyhvAG8JF65b8vqD2DpCRcRi?v=tmsjotmdd":["3d9cb694bbb6350ea52cd55c6d7d57f664de4de2abfd59c51a90e920053e70d3.jpg",100,160,200,360,{"bytes":126789}],"https://lh3.googleusercontent.com/d/1pPaimw58KQLRBSfbARg6xbGwuT_jzPEc?v=tmsjoto7y":["62af0bd90b9b7e489c0a95bda04f8a59c0d7a6477bf4a1834c37eb97bf4fff57.jpg",100,160,200,360,{"bytes":131344}],"https://lh3.googleusercontent.com/d/1gjCWlRXqFMDjLTG8--BO7JSMzR8AuQH_?v=tmsjotqe2":["e458f8267e6e3493252c9e926bc9e021e9a74c2eb221588f8fc1b07ba31f627d.jpg",100,160,200,360,{"bytes":153910}],"https://lh3.googleusercontent.com/d/1sLd9Z66ELHdYITxGrIygg0py_po5gNuw?v=tmsjotsay":["361296ea0120b6c63512ad027381597d675584759da415f5b750820ff4fef0de.jpg",100,160,200,360,{"bytes":115224}],"https://lh3.googleusercontent.com/d/1Bo9KYtLOET1tkjiuKcWjDzmRmVqOi1eu?v=tmsjotu8i":["97b344bb7c2f8450bac6b4de1b72296c687dc37b1f3f1e26b2d62104cc8a4996.jpg",100,160,200,360,{"bytes":147136}],"https://lh3.googleusercontent.com/d/1JG54Lyi-v5bKcPoBUUwGyk_tlK4rgbeF?v=tmsjotw9r":["a0414bb55d7bb8933ca243d1423ea14c44195a4e55e02d57bab975c91f97d398.jpg",100,160,200,360,{"bytes":81562}],"https://lh3.googleusercontent.com/d/11IZH1zFg6gPQPSaN1Woog-sa1qvVLScM?v=tmsjoty3l":["5f4c5b129858e96753fd1a4d7808c275287bb80e247f4f93c05944e317ef7312.jpg",100,160,200,360,{"bytes":61911}],"https://lh3.googleusercontent.com/d/1GSo03l-oRNg5SCdlhfd3RCoZGay52IkN?v=tmsjou02c":["b62f4d5dc5052404b78cf43e5eb3d83f53625337e036b45071510af3480e1950.jpg",100,160,200,360,{"bytes":182453}],"https://lh3.googleusercontent.com/d/1nYQ4p2F6CODBpLNr2FQdfWWJ2-w119u7?v=tmsjou23a":["5a8e0e429f23c58604c133ed0bbf556eed98cca63f413270610b7f898cc6dc6b.jpg",100,160,200,360,{"bytes":151823}],"https://lh3.googleusercontent.com/d/1zmfrztF9FO4cqQCumyPf8od9zSmdhEwu?v=tmsjou4ln":["f2bf91891b0d3eed396df372da9a056a0b2cd192f5d204f296732044f95e3f2d.jpg",100,160,200,360,{"bytes":155960}],"https://lh3.googleusercontent.com/d/1EwVtoUbxaCZYFPMpEv3nypnOx0VE5UEK?v=tmsjou6iw":["16de09561c30ccd4401d2103223b85ccec2dd4a07b4902b521b37be31137c632.jpg",100,160,200,360,{"bytes":153675}],"https://lh3.googleusercontent.com/d/1527xfwosSoPwOvOBjLBBT-xaSF2rv5w7?v=tmsjou8kk":["8881783b0dcd06a53707f1edd34809621be82d8e9d7c99f48ef792bb9345661f.jpg",100,160,200,360,{"bytes":148277}],"https://lh3.googleusercontent.com/d/1jITwf7RUjD8uaEG2OIwmzXwU_SIAKByh?v=tmsjp1sk0":["b2ea99e94ffe1ea85df5e4f5e6c48424db78bec98732e2a82093f540afbab28a.jpg",100,160,200,360,{"bytes":91268}],"https://lh3.googleusercontent.com/d/1lt4Nr0KuleVzSwcPK55_dMlG-MoKaYzi?v=tmsjp1uhc":["5309251cf5b3737cdda27a58a44bfbb1a91522684c6798c31c4d58a0cf905620.jpg",100,160,200,360,{"bytes":98438}],"https://lh3.googleusercontent.com/d/1tRB-_rHD1rXwM3LAo46196buukEgdch2?v=tmsjp1wac":["c2abe4b1f0806a9bf7070eadc6b0dbae9d23576be7cd56901bbea4f9ee6d5fd2.jpg",100,160,200,360,{"bytes":79691}],"https://lh3.googleusercontent.com/d/127x9JzL_bxqSdFKDjPGsUnnzXB4SrAKy?v=tmsjp1y83":["1889a40831365c34fa44903dab3eacadb491d3da895f4113ce133dede1bb281f.jpg",100,160,200,360,{"bytes":89999}],"https://lh3.googleusercontent.com/d/18Km2h14-_pGZb-iaaEEiOgtVU3M4oscu?v=tmsjp206v":["e51e3a6ec01e9416354152640c0c61fc5631a860437f9aa8a9b77fca79b4ac40.jpg",100,160,200,360,{"bytes":86943}],"https://lh3.googleusercontent.com/d/1i02fd7HFQAmZm5mxGpsEfO2hHtLxSFL7?v=tmsjp2280":["63908b4959167723d02ec3139b9719728294ae154bc256d951bda5de303721f5.jpg",100,160,200,360,{"bytes":111859}],"https://lh3.googleusercontent.com/d/1vmJrCwvd3BH95H4y26WpGOALOp31sPTD?v=tmsjp247r":["d4d912cf31cbbf157b80f3664cdc8eed40c3e9502109950d673327698b70bacc.jpg",100,160,200,360,{"bytes":102722}],"https://lh3.googleusercontent.com/d/14krSdW744JypTik6VYNy08160fNeDQBQ?v=tmsjp262t":["664790a266f1662cb26f667041cae9dab869ea18290d0625d03d0bc2d7e477bd.jpg",100,160,200,360,{"bytes":95534}],"https://lh3.googleusercontent.com/d/1ybDeBQO1qFNY76uVH8bueoYkbEFZxtr8?v=tmsjp281z":["38e42a0f8eb7c967ef2ba93855225e5a4904fe1ddd04f2827d3fe8762e6ed766.jpg",100,160,200,360,{"bytes":94773}],"https://lh3.googleusercontent.com/d/1JqwUTmJ-GrOOSmwN-0e2JvYvcqSVywgI?v=tmsjp29y9":["16a84176e777e5a44f94e62f0336e33cc93f3ec88be31125f8ee1a3885d3cc87.jpg",100,160,200,360,{"bytes":110688}],"https://lh3.googleusercontent.com/d/1VVxfp2DdzdNMqiX-G9td2C-ijlnTYnXH?v=tmsjp2byl":["aa4f4e1348896b4261612d7d4a0267d0e7f3941397e83a36f16083132f323319.jpg",100,160,200,360,{"bytes":174340}],"https://lh3.googleusercontent.com/d/1z_pdGvV7P1SFPK4gGlYRFJyLXQFzFyka?v=tmsjp2dz0":["92dd56972829a36f0e18b5eab7eb481ead840260cc8fc86ba39ba235d3979c40.jpg",100,160,200,360,{"bytes":158099}],"https://lh3.googleusercontent.com/d/1IlvG-oQ65Uz1qh73VCHzTb62iSJ0Xu5X?v=tmsjp2g2f":["ac5076a15fd1760307c5c0227fbb73c0f09e50bc11ac1e202448a47d0d075a14.jpg",100,160,200,360,{"bytes":188578}],"https://lh3.googleusercontent.com/d/1A0EqDwsGPjp7NCZi1254JIh6iYuCjJnN?v=tmsjp2i1y":["35a43a8b4c63235dd0e603ac8a785cc25f0b268a72aa791c05a3c07054c749ec.jpg",100,160,200,360,{"bytes":181374}],"https://lh3.googleusercontent.com/d/1lIkQHyDTK0B3CZaHexW71FUTfDeBNG5A?v=tmsjp2k2k":["2c82dd062b7b79ee8142fdcd224370ddec4278658bd415351efa422fe49f707d.jpg",100,160,200,360,{"bytes":67695}],"https://lh3.googleusercontent.com/d/14ihq6abUMzoFWKTT10O1FTGQVZfGCxuX?v=tmsjp2lwc":["3ee9e80d53448c93629c25a26ef026c26e4a64ec0a644989013b71c4db5c643a.jpg",100,160,200,360,{"bytes":91558}],"https://lh3.googleusercontent.com/d/1_XXQrwdokgqCX-3LWafCNYc0zfPYnJep?v=tmsjp2nsd":["b1d71a334b88de1ecf46b5d0303e6c2d6e164ec4ebb06a7336ceb6613cb072cd.jpg",100,160,200,360,{"bytes":122581}],"https://lh3.googleusercontent.com/d/1A9nIqwx90U-12q4j4nFEkSqS2DluncqA?v=tmsjp2pr6":["f2b49be30ba6946dc465029205b4822bc2f822f1adedde1d08819ec0e172af62.jpg",100,160,200,360,{"bytes":113125}],"https://lh3.googleusercontent.com/d/14myvJFkYTYBq1Kkcs3pSVNny2yoqMGCI?v=tmsjp13w4":["81d3a42bcb56cf19862556339658ef992824adb771f81b9884448a0df69e950b.jpg",100,160,200,360,{"bytes":101424}],"https://lh3.googleusercontent.com/d/1wDlDt9AfpuneVWRpfdNU2qkh9owgCzMk?v=tmsjp15t1":["89bbb5c3366459741a537208c187f4b19c4b19e986b72ae8c7966f625d01a74d.jpg",100,160,200,360,{"bytes":154745}],"https://lh3.googleusercontent.com/d/1kb1HSm7-w-275W54oOomAWAl-zVzPyLZ?v=tmsjp17se":["9003b2d157d7e6fa01bca1d0da455f661dc3930b6c1e32a4a7e8ffd6b766542c.jpg",100,160,200,360,{"bytes":98946}],"https://lh3.googleusercontent.com/d/15qDhy-lNEIvOj3EQ1skFjL_0T01YAJ0O?v=tmsjp19x2":["50e54949fa0bc23ebd9aa9171d7eb8e0f4d3ed460697d0f066808954e0acc7f8.jpg",100,160,200,360,{"bytes":105125}],"https://lh3.googleusercontent.com/d/1JumYxsEFqL23hJ53dpdyg9qrhr-_tYwb?v=tmsjp1bvk":["074378678e6f06d0c5ec20fc1fb8cb4855779069bad1d7b78c98ba3d7017c42d.jpg",100,160,200,360,{"bytes":156151}],"https://lh3.googleusercontent.com/d/1_2o0MIvKaeWVe6oqRQrmRiwFrqDP0I6i?v=tmsjp1dsi":["f6da826a687e78eb989983d650485410adb60d3e29fc5927830376870f83e12a.jpg",100,160,200,360,{"bytes":109615}],"https://lh3.googleusercontent.com/d/1yjCBNa85LvDmsC5lBYvchMotRcdXRbjQ?v=tmsjp1fui":["de417a3694dcc919321052d18cd1d8df26d7f1022fa630b87489c61c5ae7ded5.jpg",100,160,200,360,{"bytes":89877}],"https://lh3.googleusercontent.com/d/1waXo-Ei6si6WfpRvSJe8bZYZYm5eBWYR?v=tmsjp1hu8":["495684493017d9ab090bce94c8fb3be855255babf840c73b6bf3424f5a229067.jpg",100,160,200,360,{"bytes":104833}],"https://lh3.googleusercontent.com/d/1ZhIP7vjze6xQoBe9PPqxLTjeBPp9uQiw?v=tmsjp1jsi":["ce5fd95a825e68b2173bac8dc19b87f14c20b977e4a1161151191f274d2b81a7.jpg",100,160,200,360,{"bytes":103070}],"https://lh3.googleusercontent.com/d/1_XFZ1eFhOVWo30M-RiXTcZxFGvWoor7N?v=tmsjp1lo2":["d7f4119d6939fea208006b339029411e31e4b4a9b37ad95d702813715fbbc9fa.jpg",100,160,200,360,{"bytes":102046}],"https://lh3.googleusercontent.com/d/1NQ2dIHkX66SDF-BUEykhbJV9UExuiQIF?v=tmsjp1nkn":["03f15d5e69ce2d076510e489384e81c501897ae13e234b2c254d5c39a027d371.jpg",100,160,200,360,{"bytes":112540}],"https://lh3.googleusercontent.com/d/1NT17Oy-JFVj5fayMI-NeDLOtc18S2dB3?v=tmsjp1pla":["4682d6384b74970eedfca360bc52fe95489b4c5787632beb53b73aa284184b8c.jpg",100,160,200,360,{"bytes":103125}],"https://lh3.googleusercontent.com/d/1lOdLc94Wc2ph2xoyeJbgYcaQoIGJy-Cj?v=tmwnvwuyf":["f7e21951dd0757a56b8ee002ae4af18ad463cf10c1c88ad0f2d4a8fe033957b0.webp",100,160,200,360,{"bytes":101506}],"https://lh3.googleusercontent.com/d/1AprmZJ1SH4cpovlJQweqlM9D4XRVCB5W?v=tmsjp01aq":["f5e4bbd90b67837ae4ecec63171d4f65c84f88f702164f7a16520218393f8853.jpg",100,160,200,360,{"bytes":38818}],"https://lh3.googleusercontent.com/d/1SRezKjH7VCtAfHaMqoD0vl10qNv1pY-r?v=tmsjp038i":["2b58a8628dc8bb76393cc8b8a1895516e0e0356602f6dde59577cc661c58d672.jpg",100,160,200,360,{"bytes":85500}],"https://lh3.googleusercontent.com/d/1Zw9dFTJZx8MLLvG7hInaDtF6yic1wLtk?v=tmsjp058e":["d0f9c2f0ec2be687497f0f4ce4e1ecc852de78302901fad016376e1d88d0afef.jpg",100,160,200,360,{"bytes":104972}],"https://lh3.googleusercontent.com/d/11ZM_RaGNF7Ad9STMVpJ8ASxmgKu79xjd?v=tmsjp07bh":["0f102340b02e1b2fca007e9adeab44200ab356757d5817f43e32d8e4b974f962.jpg",100,160,200,360,{"bytes":106468}],"https://lh3.googleusercontent.com/d/1GioCBWbVLj-o1s-fARmb0hwvqONHKFM4?v=tmsjp09i3":["f3b53849610c892ac0fd1407fcb1416cc082b4be1bcc3d9b9e76e5b48da37e9b.jpg",100,160,200,360,{"bytes":120490}],"https://lh3.googleusercontent.com/d/1DnJf41ZgC_vGglP--ujgEjs7OvC00EDX?v=tmsjp0bdp":["55cd768aa6df6cd43670d0acaee1c3c271aa157caed6c8f9f6a812a451744de4.jpg",100,160,200,360,{"bytes":106224}],"https://lh3.googleusercontent.com/d/10kHo3mGlNx7ZSOfXvNvoGdXQE1JEyOXz?v=tmsjp0dba":["5ec3a866334fcfd359f8e75181f22dc24b9235ebbdeddc8af115ac779bc26429.jpg",100,160,200,360,{"bytes":133229}],"https://lh3.googleusercontent.com/d/1ngumfK4mdQrFgEkrjTWGGB8ybkEigRN7?v=tmsjp0fbg":["b6a9ca1a9bbb2a85fec75d61ef79ac74f74a13e4344cc80de995a6406516d883.jpg",100,160,200,360,{"bytes":110296}],"https://lh3.googleusercontent.com/d/1GCjQXWkWXTvcP0BY6c-Z2brRX6Tw14Fi?v=tmsjp0h7d":["481f8f79094546419459faca315d3b546aea163e17e0ae9a53d2a25e3a32476c.jpg",100,160,200,360,{"bytes":111431}],"https://lh3.googleusercontent.com/d/1HKdPi4nduXyMLt7G0qjrEK9CApaaQ5n5?v=tmsjp0j7b":["fbf40a631c402a16bba39e974da3727d7809285679e2f8b6aec25aede597caea.jpg",100,160,200,360,{"bytes":89624}],"https://lh3.googleusercontent.com/d/16fg16g5E3x-MQw71Ns_zT1ensY-e1NlJ?v=tmsjp0lbo":["8b194dee628107790b839e4cb3229b4a2cb77ac158863e1b68eca8d91b07b886.jpg",100,160,200,360,{"bytes":150591}],"https://lh3.googleusercontent.com/d/1wwMlepJh6yCqfN9dU2Fr7QOoIXy8q_1b?v=tmsjp0ncm":["f4c936642357fe9416e6c5b6ba87ac5b662b15751d1e15b84b21eed9eb72f2a6.jpg",100,160,200,360,{"bytes":87681}],"https://lh3.googleusercontent.com/d/1VDC6ol1MLADuhEZJPGmYtToJzwV3Umpr?v=tmsjp0p5u":["eecc42dca841aba432ac9ac034f818335e0e744f526b23bb7ce193d0464e73f4.jpg",100,160,200,360,{"bytes":96688}],"https://lh3.googleusercontent.com/d/1WqsQt-ZyGbVlIOPEcUZrkAXhXpdBOgrI?v=tmsjp0r97":["22f307ca58833536c8f96b213d95c7fe41fa1156e82dda829ed4bc0d274fcb31.jpg",100,160,200,360,{"bytes":203980}],"https://lh3.googleusercontent.com/d/1Np7AQh_axE-tb4S9x8Ckpq7ccJdkzt-4?v=tmsjp0t64":["15479787ab3169618eb6e2226a6f5cf1c0fc8385b916c5f41e0306863885c7ea.jpg",100,160,200,360,{"bytes":157887}],"https://lh3.googleusercontent.com/d/1d4Af3ar4UZWyibVRTXKhjxy-m7OVKHJm?v=tmsjp0v7h":["e0272188eb2d44cdb03ff7caadfd95775367fa73ba24519f712f0309ec2d5faa.jpg",100,160,200,360,{"bytes":61367}],"https://lh3.googleusercontent.com/d/109_a0WN5PegDSWD0g4jQpNAXt3SM066-?v=tmsjp0x3f":["bf5edfdadf2406e9bfa9db7c726afa318010578ef04c9cd0ea19d1e3ca054682.jpg",100,160,200,360,{"bytes":100766}],"https://lh3.googleusercontent.com/d/19HvsT8lwOO0MDzIk1PmPgpFSaDHLh-xf?v=tmsjp0z12":["8130448b5da08cb4aec01a0d55cefa81c611f5387e806cecae4d4d80830efc15.jpg",100,160,200,360,{"bytes":128172}],"https://lh3.googleusercontent.com/d/1Dv3KObDYEbLXiDf-vzM2d601J2aXU-Po?v=tmsjp10yb":["d972ab69ed116c6a733cc7711e8bbde80e816e39c885428ea4971b3add59308c.jpg",100,160,200,360,{"bytes":195427}],"https://lh3.googleusercontent.com/d/1e9XNTv-kQJDPHM4U_9xjiusgU3hjALds?v=tmsjoxoni":["5b849e4d9269ac17a5847acb9309f3ae600feb20d0366827a93ef101ddfe737f.jpg",100,160,200,360,{"bytes":66568}],"https://lh3.googleusercontent.com/d/17i1geWWsTQOOExtEw6qmC6ZZkPnSDP8J?v=tmsjoxqjo":["eeae43318321dc316be63a76c4f7c8738ceee2d5e7b0b4e0e5815e019fee186e.jpg",100,160,200,360,{"bytes":89701}],"https://lh3.googleusercontent.com/d/1D-rZUaoEhUbMOaJI2zShv6-QNW7le6MW?v=tmsjoxsi0":["93678ddb6f05a0403dd730eb4edaa3f6fc7997b5318493ae546180b6f07f5061.jpg",100,160,200,360,{"bytes":123693}],"https://lh3.googleusercontent.com/d/1tfBZc3SK6_yxIwvSMwD-_BRXSV8FkaCH?v=tmsjoxuer":["b50686b892cab453ac125fc5e044f0e10b57235fffdfcda3d47173a84cb3c639.jpg",100,160,200,360,{"bytes":101539}],"https://lh3.googleusercontent.com/d/1eClhS7WKOrDHfrqKg_mn_xOZCmnljMWB?v=tmsjoxw7v":["de19d79f9ed6db3b51d014d2791045c94ba4bd3e7c2435eb34faa05dbe86be1d.jpg",100,160,200,360,{"bytes":104312}],"https://lh3.googleusercontent.com/d/1r3t_LGJyaKBcaQ9UNKCGpXmPAngoweoB?v=tmsjoxy2c":["d599da54d5fd66bbd256a4c18b197a8b57e1bbc373827fee7ad3087fa2f8005d.jpg",100,160,200,360,{"bytes":63467}],"https://lh3.googleusercontent.com/d/1ZolcBxp4JOBs6QUSk40ksRs6Hpi0CSui?v=tmsjoy03s":["75df07b31fa54a9e9fa1adfcc207aa55acb4eb50c17616e5886e4f13f6e7150d.jpg",100,160,200,360,{"bytes":70418}],"https://lh3.googleusercontent.com/d/1AKBnM3m2cHJVtqgqLZTywOlJPH5rBJd_?v=tmsjoy20t":["813d83ca3d23e27d65474a2c9c5fd8d9dff6327439192d44b90823e0be05d1e8.jpg",100,160,200,360,{"bytes":102669}],"https://lh3.googleusercontent.com/d/1ldlx0A9BRlyydp6qR7Y9jE_A55m07321?v=tmsjoy3xs":["18ff7266a9bdc6a6ef43c8f3756de6c36d82a88c7d668e7c463ab54d420f3160.jpg",100,160,200,360,{"bytes":151252}],"https://lh3.googleusercontent.com/d/1oTs8pfazcqNYRwVxEFMrjDRZpHyimgQL?v=tmsjoy5wj":["c3f877dc829969e8ee95d81f512e0cde2e6adf2253c1fcd3d62e4966d0168f1a.jpg",100,160,200,360,{"bytes":108989}],"https://lh3.googleusercontent.com/d/1tmKICB8_a8-N4tq5x7s3WaTAHnKSCbNE?v=tmsjoy7nk":["f49caac33055034c3585e41a4dd9c7b81ad188c013b5fa4b21159dc8b458967d.jpg",100,160,200,360,{"bytes":80899}],"https://lh3.googleusercontent.com/d/1myexwb7Fdo_EWS8H4G2R1ZlUVLjFNuEI?v=tmsjoy9k3":["fb20159052f3e3ec76ab0c8b135ecd22f1df6c9965e5f970696e1dfb80ae5068.jpg",100,160,200,360,{"bytes":85939}],"https://lh3.googleusercontent.com/d/17_fZaezl_Vb8teQTUIeg6vbysaObJ6CF?v=tmsjoybgr":["10d85caa44c7999ed2da6d2becc8032126db30829a1c999384f7c37a1b115894.jpg",100,160,200,360,{"bytes":128395}],"https://lh3.googleusercontent.com/d/1aWeTD92f9vEFaQD3avxBdFdpmbuuGJyO?v=tmsjoydl9":["4a89267d335abf4234105aab18eb77a4622f266a53dedda5e2093e14db7e4cab.jpg",100,160,200,360,{"bytes":82083}],"https://lh3.googleusercontent.com/d/1Ma0_awDU-sOUoOaP-3DCbEYQJXlr7cOH?v=tmsjoyfev":["4fd57e1b06a2277368c8ede9068b77397458ebb6c48fc76efcc01a3d2f28a593.jpg",100,160,200,360,{"bytes":69775}],"https://lh3.googleusercontent.com/d/1_jbZTIZ4kTeHeA-ax_djykFkDxT6xrUP?v=tmsjoyh9d":["b5632b85b020279b71f762e2978b882371c4600154ff5e8c91b30b977b004eed.jpg",100,160,200,360,{"bytes":107508}],"https://lh3.googleusercontent.com/d/1TM5KqHxGVaDU9zM0mE5dkydd1GSlTiQS?v=tmsjoyj1m":["55e12cdb1278127d16be30cc59de3854a6f10066a6263871cdc227af3fab5b73.jpg",100,160,200,360,{"bytes":76362}],"https://lh3.googleusercontent.com/d/1a4R6mYRtYAToXfe_EnX5m4fo_0jspebM?v=tmsjoyl1z":["8da5cd4792323900a979e6f1709c9336e734d3f7de899002d7a8e9c0f0cb12dd.jpg",100,160,200,360,{"bytes":152869}],"https://lh3.googleusercontent.com/d/1pkplkctvW5Obk6mKy9_Gu7xn1msKgmEl?v=tmsjoyn00":["8afeeb6b92ee7ba580b524a540f83583049a3fa0ec8cf9f14b8586f8a622c541.jpg",100,160,200,360,{"bytes":121953}],"https://lh3.googleusercontent.com/d/1g8tHHDk38rLShICws2n4aWLW8JiltQBl?v=tmsjoyoxz":["eb83735c3c0f3788802dfc3124c1c3f4499e99b280c22291fc7a96494ea2b1e5.jpg",100,160,200,360,{"bytes":164936}],"https://lh3.googleusercontent.com/d/1JAtrIkKqJQiaWY8dEqro9gXlAaDOckRb?v=tmsjoyqum":["5ae5034b1e56f881b1a0aa014474971c450fac68944cf1ce89aaed886480a051.jpg",100,160,200,360,{"bytes":135311}],"https://lh3.googleusercontent.com/d/19wqlo5MtUrpZfuKBh9Pru7MUGXuLTshY?v=tmsjoysta":["1989c117032450d004aa62668cb1ed964581ccebfd6f2550b00f0cc4a5bf90e1.jpg",100,160,200,360,{"bytes":119210}],"https://lh3.googleusercontent.com/d/1DJn5T6zegXpUi2LdBpsMsRrhQccLMvWW?v=tmsjoyuq7":["221d70a607e724b3a065517eb56658bc012dfe053a45fda7ee159ceab9d30529.jpg",100,160,200,360,{"bytes":157579}]};

function galleryFile(key) {
  const match = /=(s0|w(100|160|200|360)-rw)(?=\?|$)/.exec(key);
  if (!match) return;
  const entry = publicGallery[key.replace(match[0],'')];
  if (!entry) return;
  if (!match[2]) return entry[0];
  const origem=entry.at(-1)?.origem;
  if (entry.includes(Number(match[2]))) return (origem ? origem+'.png' : entry[0])+'.'+match[2]+'.jpg';
}

// Por aba, sobrepor a latência do próximo pedido ao fim da foto atual.
// O cache persistente e as miniaturas não passam por esta fila.
const transferenciasGaleria = new Map();
async function reservarOriginal(cliente) {
  const anterior = transferenciasGaleria.get(cliente);
  let liberar;
  const vez = new Promise(resolve=>{ liberar=resolve; });
  transferenciasGaleria.set(cliente,vez);
  await anterior;
  return ()=>{
    if (transferenciasGaleria.get(cliente)===vez) transferenciasGaleria.delete(cliente);
    liberar();
  };
}

async function lerOriginal(res, liberar, inicio) {
  const tamanho = Number(res.headers.get('content-length'));
  if (!res.body?.getReader || !Number.isSafeInteger(tamanho) || tamanho<=0 ||
      tamanho>12*1024*1024 || res.headers.has('content-encoding')) return res.arrayBuffer();
  const leitor = res.body.getReader();
  const bytes = new Uint8Array(tamanho);
  const primeiro = performance.now();
  const latencia = Math.min(200,Math.max(20,primeiro-inicio));
  let recebidos = 0, liberada = false;
  for (;;) {
    const {done,value} = await leitor.read();
    if (done) break;
    bytes.set(value,recebidos);
    recebidos += value.length;
    const tempo = performance.now()-primeiro;
    if (!liberada && tempo>=30 && tamanho-recebidos <= recebidos*latencia/tempo) {
      liberar();
      liberada = true;
    }
  }
  if (recebidos!==tamanho) throw new Error('Transferência incompleta');
  return bytes.buffer;
}

async function digestImagem(bytes) {
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}

async function publishedImage(cache,key,cliente) {
  const file=galleryFile(key);
  // Uma substituição detectada no Drive invalida todas as variantes publicadas.
  if (!file || await cache.match(revisionKey(key))) return;
  // A fila da interface já limita os destinos pedidos. Fotos pequenas podem
  // compartilhar a latência, mas devem aguardar a prioridade de uma foto grande.
  let liberar;
  if (cliente && /=s0(?:\?|$)/.test(key)) {
    const meta=publicGallery[key.replace(/=s0(?=\?|$)/,'')]?.at(-1);
    if (meta?.bytes<=192*1024) await transferenciasGaleria.get(cliente);
    else liberar=await reservarOriginal(cliente);
  }
  try {
    const inicio=performance.now();
    const url=new URL('assets/galeria/'+file, SW_SCOPE_URL);
    const res=await fetch(url,{credentials:'omit',redirect:'error',cache:'force-cache',
      priority: /=s0(?:\?|$)/.test(key) ? 'high' : 'low',
      signal:AbortSignal.timeout?.(6000)});
    if(res.ok && /^image\/(jpeg|png|webp)\b/i.test(res.headers.get('content-type')||'')){
      // Validar no próprio buffer recebido, sem reler o arquivo inteiro de um Blob.
      const bytes=liberar ? await lerOriginal(res,liberar,inicio) : await res.arrayBuffer();
      liberar?.();
      if (!bytes.byteLength) return;
      const headers={'content-type':res.headers.get('content-type'),'x-sw-gallery':file};
      if (/=s0(?:\?|$)/.test(key)) {
        if (!file.startsWith(await digestImagem(bytes)+'.')) return;
        const origem=publicGallery[key.replace(/=s0(?=\?|$)/,'')]?.at(-1)?.origem;
        if (origem) headers['x-sw-original-hash']=origem;
      }
      return new Response(bytes,{headers});
    }
  } catch { /* Se o Pages não entregar, usar o caminho normal do Drive. */ }
  finally { liberar?.(); }
}

const BYPASS_HOSTS = ['localhost', '127.0.0.1', '::1'];
const BACKEND_DOMAINS = [
  'docs.google.com',
  'script.google.com',
  'script.googleusercontent.com',
  'sdk.mercadopago.com',
  'api.mercadopago.com',
];
const PRODUCT_IMAGE_HOSTS = new Set([
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'lh5.googleusercontent.com',
  'lh6.googleusercontent.com',
]);

const SW_SCOPE_URL = self.registration ? self.registration.scope : new URL('./', self.location.href).href;
const APP_SHELL_URL = SW_SCOPE_URL;
const CORE_ASSETS = ['', 'assets/manifest.json'].map(p => new URL(p, SW_SCOPE_URL).href);

function isProductImageUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl, SW_SCOPE_URL);
    return parsed.protocol === 'https:' && PRODUCT_IMAGE_HOSTS.has(parsed.hostname) && parsed.pathname.startsWith('/d/');
  } catch (e) {
    return false;
  }
}

function offlineHtmlResponse() {
  return new Response(
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c0f15"><title>Skull Legion — Offline</title></head><body style="margin:0;background:#07090d;color:#f1f3f5;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"><main><h1 style="font-size:18px;margin:0 0 8px;color:#65edc1">Skull Legion</h1><p style="margin:0;color:#adb5bd">Sem conexão no momento. Tente novamente em instantes.</p></main></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

async function getAppShellFallback() {
  const cached = (await caches.match(APP_SHELL_URL)) || (await caches.match(new URL('index.html', SW_SCOPE_URL).href));
  return cached || offlineHtmlResponse();
}

function fallbackImageResponse() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="#0c0f15"/><text x="50%" y="50%" font-family="sans-serif" font-size="18" fill="#6c757d" text-anchor="middle" dominant-baseline="middle">Imagem indisponível</text></svg>';
  return new Response(svg, { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
}

// Cache por URL (inclusive tamanho e versão manual). Só uma interação pode renovar uma entrada.
const imageRequests = new Map();
const retiredRequests = new Set();
// Agrupar eventos de carga/visibilidade da mesma renderização, inclusive entre abas.
const recentAttempts = new Map();
const FIRST_DISPLAY_MS = 3000;
function rememberAttempt(key) {
  recentAttempts.delete(key);
  recentAttempts.set(key,{at:Date.now()});
  if (recentAttempts.size > MAX_IMAGES) recentAttempts.delete(recentAttempts.keys().next().value);
}
const waiting = [];
let originaisExtras = 0;
let previasExtras = 0;
// Uma aba só pode retirar seu próprio interesse em revalidações ainda na fila.
const batches = new Set();
const requiredImages = new Set();
let active = 0;
let pauseUntil = 0;
function pausarPorLimite(res) {
  const retry=res.headers.get('Retry-After');
  const ate=retry && !/^\d+$/.test(retry) ? Date.parse(retry) : Date.now()+Number(retry)*1000;
  pauseUntil=Math.max(pauseUntil,Date.now()+15000,ate || 0);
}

function releaseImages(client, urls) {
  if (!client) return;
  for (const batch of batches) {
    if (batch.id !== client.id) continue;
    if (!urls) batch.keys.clear();
    else for (const key of urls) batch.keys.delete(key);
  }
}

function distribuirImagens() {
  // Cada conclusão libera a vaga para outra entrada elegível, inclusive nas
  // quatro vagas de prévias. Reservar uma vaga para o original selecionado.
  for (let i=0; i<waiting.length;) {
    const {key,resolve,original} = waiting[i];
    const direta = requiredImages.has(key);
    let liberar;
    if (direta && original && !originaisExtras) {
      originaisExtras++;
      liberar = ()=>originaisExtras--;
    } else if (direta && /=w\d+-rw(?:\?|$)/.test(key) && previasExtras<4) {
      previasExtras++;
      liberar = ()=>previasExtras--;
    } else if (active<2) {
      active++;
      liberar = ()=>active--;
    } else { i++; continue; }
    waiting.splice(i,1);
    resolve(liberar);
  }
}

async function withImageSlot(key, task) {
  const original = /=s0(?:\?|$)/.test(key);
  const liberar = await new Promise(resolve => {
    const priority = !requiredImages.has(key) ? 0 : original ? 3 :
      /=w(?:100|160|200)-rw(?:\?|$)/.test(key) ? 2 : 1;
    const index = waiting.findIndex(item => item.priority < priority);
    waiting.splice(index < 0 ? waiting.length : index,0,{priority,resolve,original,key});
    distribuirImagens();
  });
  // A gravação no disco não ocupa uma vaga de transferência.
  let livre = false;
  const concluir = () => {
    if (livre) return;
    livre = true;
    liberar();
    distribuirImagens();
  };
  try {
    return await task(concluir);
  } finally {
    concluir();
  }
}

function imageKey(raw) {
  const url = new URL(raw);
  url.searchParams.delete('__skimg');
  return url.href;
}

// A revisão pertence ao arquivo. Cada largura conserva os próprios bytes e a versão manual.
function revisionKey(key) {
  const url = new URL(key);
  const id = url.pathname.slice(3).split('=')[0];
  return new URL('./__image_revision/' + encodeURIComponent(id) + url.search, SW_SCOPE_URL).href;
}

// Serializar só as alterações locais. As consultas ao Drive ficam fora da fila.
const revisionPrefix = new URL('./__image_revision/', SW_SCOPE_URL).href;
const indexKey = new URL('./__image_index/v1', SW_SCOPE_URL).href;
let imageWrites = Promise.resolve();
let imageIndex;
function writeImages(fn) {
  const job = imageWrites.then(fn);
  imageWrites = job.catch(() => { imageIndex = null; });
  return job;
}

function imageDate(response) {
  return Number(response?.headers.get('x-sw-cached-at')) || 0;
}

async function rebuildIndex(cache) {
  const entries = new Map();
  const revisions = [];
  for (const request of await cache.keys()) {
    const key = request.url;
    if (key.startsWith(revisionPrefix)) revisions.push(key);
    if (!isProductImageUrl(key)) continue;
    const hit = await cache.match(request);
    if (!hit) continue;
    const date = imageDate(hit);
    const size = Number(hit.headers.get('x-sw-bytes')) || (await hit.blob()).size;
    if (date && size && hit.headers.get('content-type')?.startsWith('image/')) {
      entries.set(key,{date,size});
    } else await cache.delete(request);
  }
  const used = new Set([...entries.keys()].map(revisionKey));
  for (const key of revisions) if (!used.has(key)) await cache.delete(key);
  return {entries,checked:Date.now()};
}

async function loadIndex(cache) {
  if (imageIndex) return imageIndex;
  const hit = await cache.match(indexKey);
  if (hit) {
    try {
      const {entries,checked} = await hit.json();
      if (Number.isFinite(checked) && Array.isArray(entries) && entries.every(([url,info])=>
          isProductImageUrl(url) && Number.isFinite(info.date) && info.size>0 && Number.isFinite(info.size)))
        return imageIndex = {entries:new Map(entries),checked};
    } catch { /* Reconstruir pelos registros efetivamente armazenados. */ }
  }
  return imageIndex = await rebuildIndex(cache);
}

async function trimImages(cache, index, obsolete, replaced) {
  const {entries} = index;
  const now = Date.now();
  let bytes = 0;
  const revisions = new Set();
  const recent = [...entries].sort((a,b)=>b[1].date-a[1].date);
  let count = 0;
  for (const [key,{date,size}] of recent) {
    const retired = obsolete?.has(revisionKey(key));
    const remove = (replaced && date < replaced.started && revisionKey(key) === replaced.revision) ||
      now-date >= MAX_IMAGE_AGE || count >= MAX_IMAGES || bytes+size > MAX_IMAGE_BYTES;
    if (retired || (remove && !imageRequests.has(key))) {
      await cache.delete(key);
      entries.delete(key);
      recentAttempts.delete(key);
      revisions.add(revisionKey(key));
    } else {
      bytes += size;
      count++;
    }
  }
  if (revisions.size) {
    for (const key of entries.keys()) revisions.delete(revisionKey(key));
    for (const key of revisions) await cache.delete(key);
  }
  await cache.put(indexKey,new Response(JSON.stringify({checked:index.checked,entries:[...entries]})));
}

async function maintainImages(cache, obsolete) {
  if (!obsolete && imageIndex && Date.now()-imageIndex.checked < DAY) return;
  if (obsolete) {
    for (const key of imageRequests.keys()) if (obsolete.has(revisionKey(key))) retiredRequests.add(key);
  }
  await writeImages(async()=>{
    let index = await loadIndex(cache);
    if (Date.now()-index.checked >= DAY) index = imageIndex = await rebuildIndex(cache);
    else if (!obsolete) return;
    await trimImages(cache,index,obsolete);
  });
}

async function migrateImages(keys) {
  const cache = await caches.open(CACHE_IMAGES);
  for (const name of keys) {
    if (!name.startsWith(IMAGE_PREFIX) || name.startsWith(IMAGE_PREFIX+'persistent-')) continue;
    const old = await caches.open(name);
    try {
      for (const request of await old.keys()) {
        const key = request.url;
        if (!isProductImageUrl(key) && !key.startsWith(revisionPrefix)) continue;
        const hit = await old.match(request);
        if (!hit) continue;
        const current = await cache.match(key);
        if (key.startsWith(revisionPrefix)) {
          const date = Number(await hit.text());
          if (date > (current ? Number(await current.text()) : 0)) await cache.put(key,new Response(String(date)));
        } else if (imageDate(hit) > imageDate(current) && Date.now()-imageDate(hit) < MAX_IMAGE_AGE &&
                   hit.headers.get('content-type')?.startsWith('image/')) {
          const blob = await hit.blob();
          if (!blob.size || blob.size > MAX_IMAGE_BYTES) continue;
          if (typeof createImageBitmap === 'function') {
            try { (await createImageBitmap(blob)).close(); } catch { continue; }
          }
          const headers = new Headers(hit.headers);
          headers.set('x-sw-bytes',String(blob.size));
          await cache.put(key,new Response(blob,{headers}));
        }
      }
      await caches.delete(name);
    } catch { /* Lote incompleto: conservar a origem para a próxima ativação. */ }
  }
  imageIndex = await rebuildIndex(cache);
  await trimImages(cache,imageIndex);
}

async function publishImageChange(cache, key, version, started) {
  await cache.put(revisionKey(key), new Response(String(started)));
  const clients = await self.clients.matchAll({type: 'window'});
  for (const client of clients) {
    const requests = [...batches].filter(batch => batch.id === client.id && batch.keys.has(key));
    // WindowClient pode estar atrasado. A página decide por document.hidden, Pix e visibilidade da foto.
    client.postMessage({type: 'PRODUCT_IMAGE_CHANGED', key, version});
    for (const batch of requests) batch.sent.set(key,version);
  }
}

// Ler o corpo local uma única vez, sem clonar o fluxo nem materializar dois
// ArrayBuffers do tamanho do original. Interromper ao primeiro byte diferente.
async function imageDiffers(cached, blob) {
  const size = Number(cached.headers.get('x-sw-bytes'));
  if (size > 0 && size !== blob.size) return true;
  if (!cached.body) return true;
  const reader = cached.body.getReader();
  let offset = 0, finished = false;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) {
        finished = true;
        return offset !== blob.size;
      }
      if (offset + value.length > blob.size) return true;
      for (let i=0; i<value.length; i+=65536) {
        const length = Math.min(65536,value.length-i);
        const next = new Uint8Array(await blob.slice(offset,offset+length).arrayBuffer());
        for (let j=0; j<length; j++) if (value[i+j] !== next[j]) return true;
        offset += length;
      }
    }
  } finally {
    if (!finished) await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

async function updateImage(cache, key, cached, alreadyDisplayed = false, outdated = false, onValidated, clientId) {
  // Uma carga real do navegador nunca é descartada, mesmo se aderir à fila depois.
  if (!alreadyDisplayed) requiredImages.add(key);
  if (imageRequests.has(key)) {
    if (!alreadyDisplayed) distribuirImagens();
    return imageRequests.get(key);
  }
  let attempted = false;
  const pending = withImageSlot(key, async concluir => {
    if (!requiredImages.has(key) && ![...batches].some(batch => batch.keys.has(key))) return cached;
    const original = !cached && requiredImages.has(key) && /=s0(?:\?|$)/.test(key);
    const publicada = !cached && !outdated && await publishedImage(cache,key,clientId);
    if (!publicada && !original && Date.now() < pauseUntil) return cached;
    try {
      const started = Date.now();
      let res=publicada;
      // A cópia do site ainda não validou o link atual no Drive.
      for (let tentativa=0; !publicada && tentativa<2; tentativa++) {
        while (Date.now()<pauseUntil) {
          if (!original || pauseUntil-started>60000) return cached;
          await new Promise(resolve=>setTimeout(resolve,pauseUntil-Date.now()+10+Math.random()*750));
          if (retiredRequests.has(key)) return cached;
        }
        attempted = true;
        res = await fetch(key, {
          priority: /=w(?:100|160|200)-rw(?:\?|$)/.test(key) ? 'low' : 'auto',
          mode: 'cors', credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout?.(15000)
        });
        if (res.status!==429) break;
        pausarPorLimite(res);
        if (!original) return cached;
      }
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error();
      const blob = await res.blob();
      if (!blob.size) throw new Error();
      const headers = new Headers(res.headers);
      const now = String(Date.now());
      headers.set('x-sw-cached-at', now);
      headers.set('x-sw-bytes', String(blob.size));
      let notify = false;
      let changed = !cached;
      if (cached) {
        // Nunca substituir uma imagem boa por uma resposta truncada.
        // A representação WebP tem bytes diferentes do PNG mesmo com pixels idênticos.
        const origem=cached.headers.get('x-sw-original-hash');
        if (origem && await digestImagem(await blob.arrayBuffer())===origem) return cached;
        changed = await imageDiffers(cached,blob);
        // Não regravar o arquivo e o índice a cada clique sem mudança.
        if (!changed && !outdated && Date.now()-imageDate(cached) < DAY)
          return new Response(blob,{headers:cached.headers});
        // Uma largura trazida para acompanhar outra não inicia um novo ciclo.
        notify = changed && !outdated;
        const version = changed ? now : cached.headers.get('x-sw-image-version');
        if (version) headers.set('x-sw-image-version', version);
      }
      if (changed) {
        // Consultar a revisão e validar os bytes em paralelo, sem reter outra superfície 4K.
        const [revision] = await Promise.all([
          !cached && (alreadyDisplayed || (!publicada && cache.match(revisionKey(key)))),
          // O original publicado já teve os bytes conferidos por SHA-256.
          !(publicada && original) && typeof createImageBitmap === 'function' &&
            createImageBitmap(blob,{resizeWidth:1,resizeHeight:1}).then(bitmap=>bitmap.close())
        ]);
        if (revision) headers.set('x-sw-image-version', now);
        onValidated?.(new Response(blob,{headers}));
      }
      const result = new Response(blob, { headers });
      if (blob.size > MAX_IMAGE_BYTES) return result;
      concluir();
      let stored = false;
      try {
        await writeImages(async()=>{
          if (retiredRequests.has(key)) return;
          const index = await loadIndex(cache);
          await cache.put(key, new Response(blob,{headers}));
          stored = true;
          index.entries.set(key,{date:Number(now),size:blob.size});
          if (notify) await publishImageChange(cache,key,now,started);
          await trimImages(cache,index,null,notify && {revision:revisionKey(key),started});
        });
      } catch {
        // Nunca anunciar uma revisão que o navegador não conseguiu gravar.
        if (stored || !cached) return result;
        return cached.bodyUsed ? await cache.match(key) : cached;
      }
      return result;
    } catch {
      return cached?.bodyUsed ? cache.match(key).catch(()=>undefined) : cached;
    }
  }).finally(() => {
    if (attempted) rememberAttempt(key);
    requiredImages.delete(key);
    retiredRequests.delete(key);
    imageRequests.delete(key);
  });
  imageRequests.set(key, pending);
  return pending;
}

// Uma consulta de fundo por vez para todas as janelas da mesma origem.
let midiaEmRepouso = false;
let pausaRepouso = 0;
let falhasRepouso = 0;
function limitarRepouso() {
  const espera = Math.min(300000,30000 * 2**Math.min(4,falhasRepouso++));
  pausaRepouso = Math.max(pauseUntil, Date.now()+espera);
}

async function compararCapaPublicada(key, attempt) {
  const fonte = key.replace(/=w\d+-rw(?=\?|$)/,'');
  const entrada=publicGallery[fonte];
  if (fonte===key || !entrada) return true;
  const original=fonte.replace(/(?=\?|$)/,'=s0');
  const meta=entrada.at(-1);
  const iguais=attempt?.iguais || 0;
  // O JPEG do pacote tem outra compressão. Comparar com a origem, não
  // com os bytes de uma miniatura gerada pelo Google.
  const conferirBytes=iguais>=2 || !meta?.bytes || !!meta.origem;
  try {
    const r=await fetch(original,{method:conferirBytes?'GET':'HEAD',mode:'cors',
      credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout?.(10000)});
    if (r.status===429) {pausarPorLimite(r);limitarRepouso();return false}
    if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) return false;
    falhasRepouso=0;
    if (conferirBytes) {
      const digest=await digestImagem(await r.arrayBuffer());
      return digest!==(meta.origem || entrada[0].slice(0,64));
    }
    const bytes=Number(r.headers.get('content-length'));
    if (bytes && bytes!==meta.bytes) return true;
    const registro=recentAttempts.get(key);
    if(registro)registro.iguais=bytes ? iguais+1 : 2;
    return false;
  } catch { return false; }
}

async function refreshVisibleImages(client, {urls, desde, sincronizar, versions, capas = [], reutilizadas = [], miniaturas = [], originalGaleria, inicioOriginal = 0, repouso = false}) {
  // A página verifica document.hidden antes de postar. O estado do WindowClient
  // pode estar atrasado na troca de aba e descartar a única atualização.
  if (!client) return;
  const now = Date.now();
  const since = Number.isFinite(desde) && desde > 0 ? Math.min(desde,now) : now-400;
  const family = sincronizar && isProductImageUrl(sincronizar) ? revisionKey(imageKey(sincronizar)) : null;
  const covers = new Set(!family ? capas : []);
  const keys = new Set((repouso ? urls.slice(0,1) : urls).filter(isProductImageUrl).map(imageKey)
    .filter(key => !family || revisionKey(key) === family));
  if (repouso) {
    if (midiaEmRepouso || now<pausaRepouso || now<pauseUntil || !keys.size) return;
    midiaEmRepouso=true;
  }
  const batch = {id:client.id,keys,sent:new Map()};
  batches.add(batch);
  try {
    const cache = await caches.open(CACHE_IMAGES);
    await Promise.all([...keys].map(async key => {
      let image = await cache.match(key);
      const revision = image && await cache.match(revisionKey(key));
      const outdated = revision && Number(await revision.text()) > imageDate(image);
      if (!keys.has(key)) return;
      const attempt = recentAttempts.get(key);
      const published = image?.headers.has('x-sw-gallery');
      // Janela comum às abas. Uma verificação em repouso só pode renovar
      // um endereço já exibido. Respeitar espera do Google até no cache frio.
      if (repouso) {
        if (pauseUntil > now || now - (attempt?.at || 0) < 15000) return;
        if (!imageRequests.has(key)) {
          rememberAttempt(key);
          if (published && !outdated && !await compararCapaPublicada(key,attempt)) return;
          if (!keys.has(key) || retiredRequests.has(key)) return;
        }
      }
      const lastAttempt = Math.max(published ? 0 : imageDate(image),attempt?.at || 0);
      // Uma capa recém-exibida na grade pode virar a miniatura da mesma aba.
      const reused = reutilizadas.includes(key);
      const initial = attempt?.clients?.delete(client.id);
      const first = (initial || (reused && attempt?.coverClient===client.id)) &&
        (covers.has(key) || (originalGaleria === key && attempt.at>=inicioOriginal && /=s0(?:\?|$)/.test(key))) &&
        image && imageDate(image) === attempt.date && now-attempt.at <= FIRST_DISPLAY_MS;
      if (attempt && reused) delete attempt.coverClient;
      else if (first && covers.has(key)) attempt.coverClient=client.id;
      // As miniaturas do pacote são derivadas localmente. Compará-las com
      // outro JPEG/WebP do Drive criaria falsos avisos de alteração.
      const miniaturaPublicada = published && /=w\d+-rw(?:\?|$)/.test(key);
      // A faixa pode reentrar na tela a cada gesto, inclusive com cache de versões anteriores.
      // Consultar revisões locais e renovar pela alteração da família, sem GET por miniatura.
      const faixa = !family && (miniaturas.includes(key) || reused ||
        (covers.has(key) && /=w(?:100|160|200)-rw(?:\?|$)/.test(key)));
      if (repouso || outdated || (!faixa && (imageRequests.has(key) ||
          (!miniaturaPublicada && (family ? !image : !first && lastAttempt < since))))) {
        image = await updateImage(cache, key, image, true, outdated);
      }
      const version = image?.headers.get('x-sw-image-version');
      if (keys.has(key) && version && version !== versions?.[key] && version !== batch.sent.get(key))
        client.postMessage({ type: 'PRODUCT_IMAGE_VERSION', key, version });
    }));
    await maintainImages(cache);
  } finally {
    if (repouso) {
      midiaEmRepouso=false;
      if (pauseUntil>Date.now() && pausaRepouso<Date.now()) limitarRepouso();
    }
    batches.delete(batch);
  }
}

async function productImageCacheFirst(request, clientId, onValidated) {
  let delivered = false;
  try {
    const key = imageKey(request.url);
    const cached = await caches.match(key,{cacheName:CACHE_IMAGES});
    const file=cached?.headers.get('x-sw-gallery');
    if (cached && (!file || file===galleryFile(key))) return cached;
    // Se só a compressão mudou, reaproveitar o PNG ou WebP validado da versão anterior.
    if (file && /=s0(?:\?|$)/.test(key)) {
      const entrada=publicGallery[key.replace(/=s0(?=\?|$)/,'')];
      const anterior=cached.headers.get('x-sw-original-hash') || file.slice(0,64);
      if (entrada && (entrada.at(-1)?.origem || entrada[0].slice(0,64))===anterior) return cached;
    }
    const cache = await caches.open(CACHE_IMAGES);
    const deliver = onValidated && (response=>{
      delivered = true;
      onValidated(response);
    });
    const image = await updateImage(cache, key, undefined, false, false, deliver, clientId);
    if (image) {
      const attempt = recentAttempts.get(key);
      if (clientId && attempt && /=(?:w\d+-rw|s0)(?:\?|$)/.test(key)) {
        attempt.date = imageDate(image);
        (attempt.clients ||= new Set()).add(clientId);
      }
      // Após a entrega antecipada resta só registrar a tentativa. Outras abas
      // que aderiram à mesma transferência ainda precisam da própria resposta.
      if (delivered) return;
      return image.clone();
    }
    // Se o original não chegar, conservar uma prévia do mesmo ID e versão.
    // Não gravá-la na chave da imagem integral.
    if (/=s0(?:\?|$)/.test(key)) {
      if (Date.now()<pauseUntil) return Response.error();
      for (const largura of [1280,1024,960,800,640,480,360,200,160,100]) {
        const previa = await cache.match(key.replace(/=s0(?=\?|$)/,'=w'+largura+'-rw'));
        if (previa) return previa;
      }
    }
    // Capas de pacotes anteriores continuam disponíveis se faltar rede.
    if (/=w(?:480|800|1280)-rw(?:\?|$)/.test(key)) {
      const antiga=key.replace(/=w\d+-rw(?=\?|$)/,'=w360-rw');
      const local=await cache.match(antiga) || await publishedImage(cache,antiga,clientId);
      if (local) return local;
    }
    // Um SVG com status 200 mascararia a falha e impediria as fontes alternativas.
    if (request.destination==='image' && self.navigator.onLine && Date.now()>=pauseUntil) return Response.error();
    return fallbackImageResponse();
  } catch {
    if (!delivered) return fetch(request).catch(fallbackImageResponse);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const net = fetch(request, { cache: 'no-cache' })
    .then(res => {
      if (res && res.status === 200) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => null);

  if (cached) {
    net.catch(() => {});
    return cached;
  }
  const fresh = await net;
  return fresh || new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(async keys => {
        await writeImages(()=>migrateImages(keys)).catch(()=>{});
        await Promise.all(keys.filter(k=>k.startsWith('skull-store-') && !k.startsWith(IMAGE_PREFIX) &&
          k!==CACHE_NAME).map(k=>caches.delete(k)));
      })
      .then(() => self.clients.claim())
      .then(() => caches.open(CACHE_NAME).then(c => c.addAll(CORE_ASSETS)).catch(() => {}))
  );
});

self.addEventListener('message', event => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data.type === 'RELEASE_PRODUCT_IMAGES') {
    releaseImages(event.source, event.data.urls);
  } else if (event.data.type === 'VISIBLE_PRODUCT_IMAGES' && Array.isArray(event.data.urls)) {
    event.waitUntil(refreshVisibleImages(event.source, event.data).catch(() => {}));
  } else if (event.data.type === 'REMOVED_PRODUCT_IMAGES' && Array.isArray(event.data.urls)) {
    const obsolete = new Set(event.data.urls.filter(isProductImageUrl).map(url=>revisionKey(imageKey(url))));
    if (obsolete.size) event.waitUntil(caches.open(CACHE_IMAGES).then(cache=>maintainImages(cache,obsolete)).catch(()=>{}));
  }
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (request.cache === 'no-store' || request.headers.has('Authorization')) return;
  if (BYPASS_HOSTS.some(h => url.hostname === h || url.hostname.includes(h))) return;
  if (BACKEND_DOMAINS.some(d => url.hostname === d || url.hostname.endsWith(`.${d}`))) return;

  if (isProductImageUrl(request.url)) {
    if (/=s0(?:\?|$)/.test(url.href)) {
      // Entregar os bytes validados sem esperar pelo disco. O trabalho completo
      // mantém a deduplicação, a gravação e o índice vivos até a conclusão.
      let deliver;
      const ready = new Promise(resolve=>{ deliver=resolve; });
      const complete = productImageCacheFirst(request,event.clientId,deliver);
      event.waitUntil(complete.then(()=>{}));
      event.respondWith(Promise.race([ready,complete]));
    } else event.respondWith(productImageCacheFirst(request,event.clientId));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'cdnjs.cloudflare.com') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // Navegação HTML: Network-First para refletir novos deploys instantaneamente + fallback offline
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then(hit => hit || getAppShellFallback()))
    );
    return;
  }

  // Bundles com hash imutável (store.<hash>.js, payment.<hash>.js, *.css): Cache-First 0ms
  if (/\/assets\/(?:js|css)\/[^/]+\.[A-Za-z0-9_-]{6,}\.(?:js|css)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        // A conferência de uma nova versão precisa conseguir substituir um cache incompleto.
        const hit = request.cache === 'no-cache' ? null : await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res && res.status === 200 && res.type === 'basic') {
          const esperado = url.pathname.split('.').at(-2);
          const bytes = await res.clone().arrayBuffer();
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
          const prefixo = Array.from(hash.slice(0,4),b=>b.toString(16).padStart(2,'0')).join('');
          if (/^[a-f0-9]{8}$/.test(esperado) && esperado !== prefixo) return new Response('',{status:502});
          await cache.put(request, res.clone()).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // Demais estáticos locais (imagens em assets/img/, manifest.json): Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request));
});
