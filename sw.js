'use strict';

// Skull Store Service Worker — Cache de imagens do Drive com renovação sob demanda + 0ms em bundles com hash
// Bypass absoluto (100% intocado) em Google Apps Script, GViz, Mercado Pago e localhost.

const CACHE_NAME = 'skull-store-20112413886';
const IMAGE_PREFIX = 'skull-store-images-';
const CACHE_IMAGES = IMAGE_PREFIX + 'persistent-v1';
const DAY = 86400000;
const MAX_IMAGE_AGE = 30 * DAY;
const MAX_IMAGES = 256;
const MAX_IMAGE_BYTES = 96 * 1024 * 1024;
const publicGallery = {"https://lh3.googleusercontent.com/d/1t4xdfbpgkh9Mz_vhwfBmyijd646_wqPy":["3d17c8737b1a9e1e4c795907397149472903e3be59873f9b6bbc7b7a02c370a3.png",100,160,200,{"bytes":1997536}],"https://lh3.googleusercontent.com/d/1QnoznhFue80FhnY5yf0_NBeamHiQ_fy3":["c147384972f8a70266a83a198ee76f2838e654cb97482cd653ddf3245394d812.webp",100,160,200,{"bytes":967536,"origem":"869394b6bdbc58489363c8d4d82d7cdac929cdcbab2ee52370e0e93b861727e1"}],"https://lh3.googleusercontent.com/d/1cH4QYrgf6D5R01qW_itOqYFxf9lixK7j":["696f061c4caa7ce843fb7cdad2b3463e8aef596bd44bc15e66ad72ae8aaf0f2d.webp",100,160,200,{"bytes":934100,"origem":"a03189364df15d9abc20002be2fdc2dd5dcdf075026ccbc4d12ff97a9d95a4fb"}],"https://lh3.googleusercontent.com/d/1VHJO6giMqCZn-X4C_C-HJ98e6efHN6GD":["5f9d3045f60ad1cab01d8f028e73ae0097234dc53252649497228a684b797f6e.webp",100,160,200,{"bytes":184356,"origem":"d90984cd4485856ac2472ead66057678c8bd7b77413734625d00d3a55743f7f8"}],"https://lh3.googleusercontent.com/d/1_u8F7-VjS5_QShd8BHdgICeNlzfKWdJf":["35e2777e69589b6fc22438a0c55702366d2257223a92d35033f9d5ce224448bc.webp",100,160,200,{"bytes":920478,"origem":"7b9d6b909e6b3db97419d74d850f6d0f1e44ab8ea27789fed548e83cc624bf7f"}],"https://lh3.googleusercontent.com/d/1f1vKSmsBsMIopUWCOkRzCRx0_Fe0npfK":["5e1272c3f4c613c7572c712bb0d6c5d42d90f8049faa0948440c232f46b9341a.webp",100,160,200,{"bytes":552044,"origem":"5e4ec7a5e728f695ead4d024afa780d35cd8be6d7a9bc7632982571f2844521a"}],"https://lh3.googleusercontent.com/d/1obDNwVkgIdT8PCfpJANzJJlkTvlMT6dL":["773543f4c9894b87218efdb6acf80321b717e78773a2a179dde272f97a866df7.webp",100,160,200,{"bytes":415806,"origem":"a01161996749004100e8d76aa960ef1015c9830d27c8edfdc7e48c2f1b7d7e34"}],"https://lh3.googleusercontent.com/d/1JpDxXn81f_Xme96eWO7DWj-QUXC7SJDk":["a4495e7b518a11dd7a835a6f9bcef46c455e5ff348d4aabefb2d5f79a243b519.webp",100,160,200,{"bytes":226578,"origem":"f33e3af227c365abdd47b8295db77533a6425c3d8e487f5f79b0cc698186acca"}],"https://lh3.googleusercontent.com/d/1qJBHdvbk2M6DmaUOo5cea969i0IEpSkK":["af41f1db2ff026ef0fa286d3fabb9623aadac1ae33b8f4f746f85450502b3191.webp",100,160,200,{"bytes":174914,"origem":"03e4b3ec9f33decc61173702216c66d3f5b015ce3105676c055e25d11b8e34eb"}],"https://lh3.googleusercontent.com/d/1m9ITkeYiXyxgDh-TQjgugE_Bm4zYfWtH":["745f1638f88dd948954338034bff2b0e98211e767fc078aa99cd6327628277ca.webp",100,160,200,{"bytes":6064,"origem":"632f8eadb5f95e96cf30079d72e30710661be7844787aa616002065e2dc28243"}],"https://lh3.googleusercontent.com/d/14xO8FlDbMBvjC_PLS6aQgbkJVdU-OKWo":["38e579d20a7befd3efface90b5080d63b48da6ddc0bc818e751a7a440a97d890.webp",100,160,200,{"bytes":446594,"origem":"d37e78b60df4572959b2d2a2ddbf4582aba4d9a2e3af2506672aa5c0a39d3806"}],"https://lh3.googleusercontent.com/d/1h56aZy8DVEDb67gW4hYj4LCdujZurYlS":["1b6ffd440fbc16e578c61a93e6553fff55f3dc9a521461b86b86f0a4ff71337f.webp",100,160,200,{"bytes":930252,"origem":"c542406b637a0be56a07e4237177c8a2191473107b66aebb6069f9a2376f2b1e"}],"https://lh3.googleusercontent.com/d/1qfxBIRTjPOccmmpEI9-kbUP0x5IjEvLa":["c544a2373625a4ee4851d40de13ee1da9412c38c0734974611d6cec92f978f71.webp",100,160,200,{"bytes":566432,"origem":"414fb3db430d26461c57d0ee6fea24054f237b245d9daef0a4036d77d9db619f"}],"https://lh3.googleusercontent.com/d/1yCS3Uwn8f35MQtfS-DGXSxlvXoN9DQMY":["988e5b9a393ac32ee870b85d25c33f76f1cd9bb7a1008cc7ac6d2d5ee3508a41.webp",100,160,200,{"bytes":554308,"origem":"b442520a21b54bdd48e1d805ad65d21f542e0fe8f1439744edbc261a47701749"}],"https://lh3.googleusercontent.com/d/1OC_4Au9JLgxraBjPaDsFplv-uh5B61TA":["b7734d67e2e23a945c0964acb96d6aaef974e815d240ad3943db41c8500c17b0.webp",100,160,200,{"bytes":180946,"origem":"1edc7f3245217512115bee58d63437a8b1043182746a0f85ac49215545f5a47b"}],"https://lh3.googleusercontent.com/d/1PsFLAOMShUefj5fS5vsUA2gSRW25tWJU":["73e213978f903b5ee35c17e31930a1c36ceed06525869a7dbfeac2e1573115a7.webp",100,160,200,{"bytes":308912,"origem":"312b627df66fa26146408da98f9d0e16eb0bd38557046a1d61056fed70f4452c"}],"https://lh3.googleusercontent.com/d/1dAE2oFZf9e8YrmqDGqZY7ZF1gyNjbnnP":["a4495e7b518a11dd7a835a6f9bcef46c455e5ff348d4aabefb2d5f79a243b519.webp",100,160,200,{"bytes":226578,"origem":"f33e3af227c365abdd47b8295db77533a6425c3d8e487f5f79b0cc698186acca"}],"https://lh3.googleusercontent.com/d/18bZTHx2NSLDXt8IXh9gIKrkYJaB8Eq3y":["81baccbc54aac9d7dc3780a1b900a2706d4c3e0e1e54b0195af357f48a297970.webp",100,160,200,{"bytes":268322,"origem":"17ae84cd083451576acb64a1433d4ce77306ad8022cbf43af550d7c24df1d05f"}],"https://lh3.googleusercontent.com/d/1Tq9kxpEOxSA7_aDb0VoveRy-R13VNioa":["af41f1db2ff026ef0fa286d3fabb9623aadac1ae33b8f4f746f85450502b3191.webp",100,160,200,{"bytes":174914,"origem":"03e4b3ec9f33decc61173702216c66d3f5b015ce3105676c055e25d11b8e34eb"}],"https://lh3.googleusercontent.com/d/1n3WDldEyQ9IbXiN125WPLqJm0Sv9jwux":["29dc703bfd95266965df32f1913467bf47140f540606b79f35e6ef9f02ab7635.webp",100,160,200,{"bytes":771796,"origem":"95bbbcc62526f9e37df24eb587a1edf6c3171e12829e0e9bd283a68e06d0e793"}],"https://lh3.googleusercontent.com/d/1r10ZHCbvVmKCOnLqT5n1yEJRwCNo6TP5":["7fa117e2fa46ea9599b114199df129f1eebb9c89dafeedd2711ba44ece420125.webp",100,160,200,{"bytes":281410,"origem":"cf52968723f15e9214abb316b233f06f867c6eba37436e79a2cabbc4c7e69a63"}],"https://lh3.googleusercontent.com/d/1YjdFU_AuEnzecdF_rZdO5u4ObemiwPhv":["745f1638f88dd948954338034bff2b0e98211e767fc078aa99cd6327628277ca.webp",100,160,200,{"bytes":6064,"origem":"632f8eadb5f95e96cf30079d72e30710661be7844787aa616002065e2dc28243"}],"https://lh3.googleusercontent.com/d/1AFaWXoqLkJ_BsoNDdpvw8UJHf412tiNi":["eb71d3a7628896d1c356bf87482155be17b3ddc06d9227839c66b8b4f092f832.webp",100,160,200,{"bytes":855852,"origem":"de92cb2500f450c49138b3dcb57b4b6ce6b5418de7389c7cd89befcec3b40a30"}],"https://lh3.googleusercontent.com/d/1emJcghFPmjx66-a_RYrh0vEkKfgVKw1_":["b297d0c12e21cb1da95a08b0acc94358b2ed287c954225b03657b5eba409cb21.webp",100,160,200,{"bytes":867770,"origem":"ffd569d6d6374c35aa92b83b3a84621f1b177f56fa105ce17a91a5c4a1e47094"}],"https://lh3.googleusercontent.com/d/1JCnTrLLxD0lUdoDr0C_iYDU2Bui0mXjh":["76aad11bb0eacc2b15346fb0c2caff68892875ab8788af82bc70c6a4316e7257.webp",100,160,200,{"bytes":580810,"origem":"bd748fb3ae4dd99f0aa22fc912bc1b4be7b27fbcc211fd846ee4882984c841a1"}],"https://lh3.googleusercontent.com/d/1ZVsGql9rKa1j9-7VNRrJ2FbqNjMLVzxL":["2ba00c5008317d7814353d03295edb53858ca5544a259ce41c1ff79278a37b5b.webp",100,160,200,{"bytes":555518,"origem":"1efed731063e3b744d7eb41b3391c67dba62b58adb3140608835e7747ebe99b6"}],"https://lh3.googleusercontent.com/d/1591FoV8LGJoAveUbq3A0BpMEwQ23lmBT":["47d037e5a9ca150fcd93325886f957e138a32ae43d3fe30e4b240307c31fc7e2.webp",100,160,200,{"bytes":808044,"origem":"3c16bfc21033b4abe23921cd3a0711c37377960230690061ecb8d1863bafa0ac"}],"https://lh3.googleusercontent.com/d/1gOzNYuOuMzosYQ-TMSHiJJqH5m45RErf":["d9829f62273a58a368f55ecbaaf89e297d5af2b2a675443ecbf5c8e37979e720.jpg",100,160,200,{"bytes":142144}],"https://lh3.googleusercontent.com/d/1g00XNRid0kzhnUnqucMwJ0BCUsWnfrHD":["48271c7fb28f32b7bbd3645bf5a0d454b7287ccd7ddcd7ba5c755ef0cc11da36.jpg",100,160,200,{"bytes":137934}],"https://lh3.googleusercontent.com/d/1zThHw8M_OXPBwkwFvpkuhUwXb8vvoptM":["1e74dae826b95bd6fd4b0f1d8291cf44efea1eb5b77610108fb18f7472bf85ba.jpg",100,160,200,{"bytes":147927}],"https://lh3.googleusercontent.com/d/18UMaPIu4MlmOkHzLif7z5rQiqygmicsF":["2ce0c76a45b0148fb788f032bf8f66a873c6a1bfe5243bf647a097966717a436.jpg",100,160,200,{"bytes":81755}],"https://lh3.googleusercontent.com/d/1cLYzJG_J1h-LMVv_73RqoLU_s9GQuZUq":["bb5f2c1b68fd5cc18d90adfdca3279383010bbccd950275aa4f6fea597b9e72b.jpg",100,160,200,{"bytes":89011}],"https://lh3.googleusercontent.com/d/1MgX5W6IvBgBhlJOsflRg_hIZ3fkCEsW9":["7d44fe36a4fb5a0073f6f1623e659689108838c8118352576cec572e370c3dee.jpg",100,160,200,{"bytes":88134}],"https://lh3.googleusercontent.com/d/1DB-MlZO1Aa7YWIdY0zML7Jgx4bhVyz2E":["ffb8f6c79336a9616ec9934de351f217d3489310d42210fa4767bfd3ef86727a.jpg",100,160,200,{"bytes":67831}],"https://lh3.googleusercontent.com/d/1buX3dEOF2dIj4IpksRo9hE_akdbMpYtR":["508b3e206cf04832188bd204262a471a8cf8da11f0f805af0603db0494cd1a1b.jpg",100,160,200,{"bytes":264025}],"https://lh3.googleusercontent.com/d/1U7r46bgbqrx2YNelfI5ajFuJBtRl6XDU":["f309ff5b7b9a7beae908c9613e79c809de608c227891076f94c464468bfc729e.jpg",100,160,200,{"bytes":227976}],"https://lh3.googleusercontent.com/d/18VMhyZ0gQWaF6I4O0yL7ed62FtmeqYlT":["0029cea169809109614f3a41060b4fa896665a6b4b6324b141598435f980cb4a.jpg",100,160,200,{"bytes":129457}],"https://lh3.googleusercontent.com/d/1nrjMr28_UIIFOmuiQZl-zf_ir2gQQRR6":["71d3b6463b97d8a8fe3f040108dc170a2f2230a2f3300acfb12a9f9a11adc887.jpg",100,160,200,{"bytes":148679}],"https://lh3.googleusercontent.com/d/1GfnuASWw-sxZfxz_kNPcaBWOE3gPRyvT":["1ecd3d5f5f208a2648c12b371e0e2a0bb5647ce8dfb7811fa38717c26775817b.jpg",100,160,200,{"bytes":110957}],"https://lh3.googleusercontent.com/d/13QcuUU4EVnZgTNlnar4hEar94dKqcyFr":["7edd88de3f7e4aef72981ff05823996f3b6bd5fa33bb2d07f70dc4b2c82b816f.jpg",100,160,200,{"bytes":118575}],"https://lh3.googleusercontent.com/d/1j2Ma-uxlsEVmjctg-p_jUBTIpjFlBomN":["ed9ad92f5771ec3554ceb7000e9e7214e6bd66db028b4cc28a8f507debb52537.jpg",100,160,200,{"bytes":98214}],"https://lh3.googleusercontent.com/d/1i9_Ye_DGQQfa0W7h_-a2rDwB7kAzbunh":["a438ccf21371ec142332d1271c98445219650b02a3750dd4913601c85d659bbf.jpg",100,160,200,{"bytes":65519}],"https://lh3.googleusercontent.com/d/1GHnTHtDYb0ihRXCLOo-FootvYvO3-M7U":["bc4b5d9b5358e630cd3290719423d3a2974667d188264bebc31d75fef6e65388.jpg",100,160,200,{"bytes":94597}],"https://lh3.googleusercontent.com/d/17_A8FRxSizg2gAX7Kf2qVcz-OGTXJt62":["286ef12b67712b3d6a6fe1059da7ae0d2bfa4ac2158db138bf558fd122b1394f.webp",100,160,200,{"bytes":355682,"origem":"1a900af2e9d60b0da0dc0bbb8f7821dd59e97ec2e501b8989e3f9f2301fae027"}],"https://lh3.googleusercontent.com/d/1_Q5rGtrNxtKkaLHmqSeANaG8ks8gcQGk":["bcf26e5a7d46174258baa82d20e60c95c34c59f30127eea6a1beea4d6b283904.webp",100,160,200,{"bytes":513664,"origem":"9f546ac4b24409c81a2f1604a14fef96fd6ad2948a318893eaaf90f277fa82c3"}],"https://lh3.googleusercontent.com/d/184huUDqlwQYeD96O9-mEorCbEuItNAtj":["c5a2bb8238cdf5c7b28f2ad1bd92346111c86295a034b478ff2381130a50e03b.webp",100,160,200,{"bytes":217444,"origem":"bb3a85122e9bc9c2036c6d75c2d5263b1511e0b41d1f8cf6ce192be39c33e02a"}],"https://lh3.googleusercontent.com/d/1RRKBeVkRYYfbRQ0wXa4h-yCNqM5r2bue":["906ce594c0295b30aee674f3c047dd146795fd2ce8ea6b38adc66cdca98ca054.webp",100,160,200,{"bytes":76834,"origem":"f4f7c0af50199c19b0979fd149daa883349a03c0e515e32e2a73920658741bea"}],"https://lh3.googleusercontent.com/d/1gfvM6Jfa1sCP-ZBa5jnK3QfhRF6eQ1aI":["07cc2da7473f8ed964942b4ace928fc2c6b38bf8e665bebc8d905fd5c2172579.webp",100,160,200,{"bytes":158018,"origem":"836b7aee9b3b62b46af56ea15418083a811a88aa300707b2d77d1bea947a14af"}],"https://lh3.googleusercontent.com/d/1_8TPZGskFT606vUyPQC3_3a34cnOFfrR":["173a5f0c2970f0febb18b25d83283de39a726ff34ae6cf64a3240de3d6356dc6.webp",100,160,200,{"bytes":74214,"origem":"05590deaf79c2830130e2254aaca89055d750e5ec31041b747e082393799ea8a"}],"https://lh3.googleusercontent.com/d/1BLT-gkbx-cOXNp1HHIpPbdVX6sZdXUEW":["b67be93b20a34ae5208a19b6e94e592b875ba4b8c24ea9ad9ee1556600ef171f.webp",100,160,200,{"bytes":150636,"origem":"0fc8f37e54346d5544078aac31dd3aefe51875362cd3861116259250221daab2"}],"https://lh3.googleusercontent.com/d/1mz6Pdd--KliuLAsiFpvIrcWBR4Eruq0y":["3e560a41ce87fea5a4911af75e6347f80aeb416500fffa65ee03871f267f6075.webp",100,160,200,{"bytes":268060,"origem":"d7ef4a4f69ee491913ff8ce24b2dd84b69739fd607181d9fd323cf9d8fc1ff05"}],"https://lh3.googleusercontent.com/d/1UWsquwt7249VZhDSJAVGEQ6Gv36VvCKN":["b537af8a5cd9d76d3bfc15c56ceef6ab5292072d1df9a393fea60cef5f7c0f1d.webp",100,160,200,{"bytes":364606,"origem":"11da4b631631e96994a420b309ccb73944ffe49531bec81560864cb4b84c8f37"}],"https://lh3.googleusercontent.com/d/1_WbOiXHfURDeg4S3eHizarEc5bCKZXr4":["691e636ee50a285b59ddf1dfdeff13412070e605a3928eeb92ad0cdf73010f94.webp",100,160,200,{"bytes":266296,"origem":"d77c48c02ef42591db5a16a544ce4f5fda76d5d6ec54308b352caed146b0734f"}],"https://lh3.googleusercontent.com/d/1HWxQOeS_YRSbfUMkjGq0a6gXa2BMvTv6":["1123226b2e573822ffe51444600119354d40686b333fbe3628447a93d9c96cc8.webp",100,160,200,{"bytes":395112,"origem":"8088273ac36dc62237a860879723a2b12b6f4178c46a90bf8b0171feccd3e2ec"}],"https://lh3.googleusercontent.com/d/1tu9CAA-3YULPolsxb7ZhkIDqGIAjJCqk":["1e307f66be409a43880e453218295410b42cff13e3453f22b7f047ed5152bd49.webp",100,160,200,{"bytes":275026,"origem":"2e564f89e53ed61dd4db84d952f9e56fda748356cee2d494d997df34dd98091b"}],"https://lh3.googleusercontent.com/d/1i-ir1F3VTzjkqnOP67GNqKRxL5zbthAx":["e7b7e5c951a74764bd65f0f06212498c1fe14f094935e44cd7c44e6052acadb9.webp",100,160,200,{"bytes":350462,"origem":"3742bc0dd807882924d3d2cab19885f57efc40163ba2242953ca28697abe959b"}],"https://lh3.googleusercontent.com/d/1iQ3UvslZ3KYeerZ3FwkX9Ui1UNvhQkZT":["c5d781cf611168f2b9805cacc2861626a963db702d426b7d658a4ff250bbe149.webp",100,160,200,{"bytes":257970,"origem":"a557a6c89d2cf5d9f5c39b85db9faf08788bb763c550f70b887dd1e7257f190a"}],"https://lh3.googleusercontent.com/d/1QtdfIIgbFJHdHkYypm7oFh5PKM7zhwPa":["ef8414ee9585d7780f0fd13afeedee15e73bd24a371bea70b1cc2d698991904e.webp",100,160,200,{"bytes":4660,"origem":"c1679bb58c0f8c3473b984c56fbb0d86b64d5dc7b8335437c3a9fdb9839a6819"}],"https://lh3.googleusercontent.com/d/1uEsqR34bWrUKjQGkZAgiVjY3W5wmw6wf":["16c3b6568e5b7097bdd980597b9a9123fc2a07be71be6e0c8279126fb9b9127f.webp",100,160,200,{"bytes":777906,"origem":"271aefa5045397570c82aca82c64a80755822c65077528527c6602f84871f765"}],"https://lh3.googleusercontent.com/d/1fEgeMWXiMKxbHtcpMWhpg3ieoKv2xWH9":["9ad70619792f14afe9f6c8cac1ae0037bd39129dbc73d2815720361bbc5b010f.webp",100,160,200,{"bytes":788068,"origem":"0381e3bdd33049a7da1718806e9eb8f304775a94e193b933d8d0a2b9373728a4"}],"https://lh3.googleusercontent.com/d/11b2OdCC2e2hRrqa5OiKsEdm3y6gmTmKo":["6c2decb94401c6ce20fd257164e8be39ec79adc3b6a99d9baddb1be2071c6c43.webp",100,160,200,{"bytes":665904,"origem":"98ca2b79ad4e14e01864614373f38ac04ad14e2d13b5d19b370d34a395ac140c"}],"https://lh3.googleusercontent.com/d/1bXcUDixY88-N0RlBfE6KO9WYBSrjX1Ms":["988ce46fde095917e8c4830d4a56341cfee9e6807ab70f0b2d7d44a6ea4620c6.webp",100,160,200,{"bytes":371252,"origem":"e3bd8bcfff0bfe79a78322c138ef4e0b1e0d861ee437ab7a98f48069555fb9d0"}],"https://lh3.googleusercontent.com/d/1rUKCIVwPn09l8O6GhnatxpThwiT6Y9OC":["472104f5470e8574bf93dbf9a1ccb158b2a27a663f643109357576dd9f806c9e.webp",100,160,200,{"bytes":326014,"origem":"ddef486c1a854b3d0e9a6a7a6d8be948360f2bb88b47198269230b01f5c2419f"}],"https://lh3.googleusercontent.com/d/1IINPSaVJNyJorfm5FPcpXQSeVV8rZXZp":["bc52e4d7bf7e01a446a71873f17d267eac9ace250d004e7406943ee764fb39e8.webp",100,160,200,{"bytes":331250,"origem":"1c7d78c659d36bb94925973b8c698518f92bb0cd059342cb7a5f0d72361c61da"}],"https://lh3.googleusercontent.com/d/13ItwsNpfCkWEjXsLRW04drTrQUOQ4c2d":["f818a4768327b2e91f7186c8c5224915f4892c06b68d4aad85c1011e281ea585.webp",100,160,200,{"bytes":234948,"origem":"da5a842bcac2c9ba8a38bb4c81e9018cd81987b7371a7e239aa07aa6e923da32"}],"https://lh3.googleusercontent.com/d/1wpY9cAbRpZFYSksPjddnNLbLiGgjoSWb":["4e04da9e1eaf942f8cf3b860dfce9da9854077849f8147edb8734f48d1ac7a2a.webp",100,160,200,{"bytes":168332,"origem":"7a67dd545cbca6bbbe49b6f52ced992f9cf1347fac6f9b06645925d1c1057696"}],"https://lh3.googleusercontent.com/d/1-cDYd_cysRJ0bBmy7vcBli-msI2Zorzf":["d5758c25b10d5c02fe2c9da7c3a5b1e99bea3addde8d6ad3a4485d09ee23f983.webp",100,160,200,{"bytes":481940,"origem":"d3cf93c0ae40af0fa8bdc5435cd3dc076570fc4952743be29689f58a0e4eb290"}],"https://lh3.googleusercontent.com/d/19NUwQJFSc-icN4GDl1122Sm_Y7xohfmw":["c70842f87a90ebd9baf5711be2a41ad14474afad4e02bcf5565cccb7dc828917.webp",100,160,200,{"bytes":469564,"origem":"5a87fa0d334ac4ac7df17d88d3e52930df3978966e0b21af747cec3ca494da5d"}],"https://lh3.googleusercontent.com/d/1f04vS7Z7L-fwx3o9FZtbuXWftdEBjIia":["8dfe077cc5e2e903857aea126bc0142816c332b677c0413c9c1dfe5d13854028.webp",100,160,200,{"bytes":263770,"origem":"71f70dc126d8a2deec2531e28d8221f029e16424c7c679d1c40432b2353033f1"}],"https://lh3.googleusercontent.com/d/1Z-NPDvIf81ohiFGVE08l_cXZNKT3o6nA":["b0f8a8d2a5d5f69ed72b88baaa8b14bfdb548fcbdf3db08159f0c0441b6dd289.webp",100,160,200,{"bytes":422674,"origem":"fe0c1f431eb9c275129caa069ee4f8277d20a520ea2106416597fedca13e84bb"}],"https://lh3.googleusercontent.com/d/1zoVbX7AnZ2Dm5Hgash84wISnA-cjH_JD":["7e43b5f50f7226b28d1db2f01d5303266e8ed28564028c2c250277bfe4a5cc35.webp",100,160,200,{"bytes":422564,"origem":"4c4731228e5bac5ce53064fadbdb217dfbab16a48108c2084d4fe5090553d4d4"}],"https://lh3.googleusercontent.com/d/1j-t1W6YH7psbwTnEEi-YbFskCB9yy4zm":["0fff388225b16a2229a339becf849166420f51049f2f7c320cd735040a90df70.webp",100,160,200,{"bytes":376698,"origem":"230831210a1c683daab9f7a57de25abfaf088157c26bbb4971be624140642608"}],"https://lh3.googleusercontent.com/d/17RWWVa0oRfigoi_A9mfsKTsVXGcODIlu":["935770a05c5c83463aeaef39acf4d081eaa4df535252d672b1a050e1035fc411.webp",100,160,200,{"bytes":814020,"origem":"05a5a822bd61b043a5c0192e0e7ddfafc15fce933b190cdf5cce78cb288b80c9"}],"https://lh3.googleusercontent.com/d/1q8u8ZaVlxAVD2ZbDMgJDLBmjf9bo4b3e":["4ded6965fe0b95ec46d92d717bca3bc17fea61c01f306d1996a824a2356fc413.webp",100,160,200,{"bytes":769914,"origem":"818c5b876d730eeb7f9ca309eeee269b2f07a4c5c69f736818a60ecc2125e05e"}],"https://lh3.googleusercontent.com/d/1b5nAkV7JykhQmtJyR6d-Zi6hZussbuHT":["727ac8bd14d72ceb79d51d1ae566205fa9bc404d21a91bb19e943fd5df45dd80.webp",100,160,200,{"bytes":159360,"origem":"c553dc011f651ab236a4cf923500c6146658915a570f69ae7837f9fb29c315e8"}],"https://lh3.googleusercontent.com/d/1klBWMZk38NgmFaDmJWLSvoMfZ5AuhfMU":["db0cbfaf157870b6c0f37d25fb21e3721475d87fa25fba20b286526ac2017517.webp",100,160,200,{"bytes":367636,"origem":"4c0075451b64e9ea208870e4fefb469c156d19925174bef9b350eeb56852fc32"}],"https://lh3.googleusercontent.com/d/1u-1ntBWggih9JFArBYrECHhQhXNfoxYo":["6a4015619fd32ec8bcb2d8a9549344f67f8675977cc37178891c88f9e6c5ca73.webp",100,160,200,{"bytes":794058,"origem":"2f6c6cb2ba577182895e7189e14c5f140cdd7d2a83a0a1eeefe00892ff646e9a"}],"https://lh3.googleusercontent.com/d/1jGVjGCsDLoQ_H29fBK6Ny8xQcTfyjbfc":["3ed7afc2e34ee5b859591849c1224891e20d19f0f367a84a0a5926d94556b87c.webp",100,160,200,{"bytes":668094,"origem":"c4f6f5cedcd0f3d08f60f546893d9f6fbe38964b2b1956ef9eb339ef9950d29b"}],"https://lh3.googleusercontent.com/d/1xigDgmaezSY_rN1CE2C0fSJApHfSfLEX":["9bbc0a9c63261ce8a78734c2d8159fa857791691da809948803c7fd1d2aed2a3.webp",100,160,200,{"bytes":508712,"origem":"d1dc9d866076c038d241b20fdf87bf6ed6119f0aa1588c31c47aa62367dbae60"}],"https://lh3.googleusercontent.com/d/1QaH_jZ98oXEX_aGUmmgKeAEx_FGivuuZ":["588f9d20ce593aeb13937acab959ad42092d061a268daaaa0a67efc6741c0f2d.webp",100,160,200,{"bytes":311890,"origem":"e8865589ab32b0947e6807efdbbf1ee405e9556a579b441390741db8484706c0"}],"https://lh3.googleusercontent.com/d/1HQKLGiP50cav5LDrGgXEjkJNoMf5NBIX":["8e220506d4fa0163c21b19d4f455218a58855a9032d37100df8f879e97557609.webp",100,160,200,{"bytes":366850,"origem":"3bd1e2ce7933815a5e5bafefaa0c54384a5de1a315bd17913866a7c7c833a8b8"}],"https://lh3.googleusercontent.com/d/115-mCwR6Siq3if8rjPzg-DOV_OdnAXYP":["c16b7a21c4fdbe7c2b743b19bfd0817fff8a8acbc89afeea73f25fbf4cdbd65d.jpg",100,160,200,{"bytes":98484}],"https://lh3.googleusercontent.com/d/1I9MZ9a5afrEqlsdgGYH9aBfIKi5S2OyJ":["23ea47a49e381f5170c215152a2e0fe2145abefc0f8118dc288256f18f5229df.jpg",100,160,200,{"bytes":94763}],"https://lh3.googleusercontent.com/d/17vtK94UtFmnMACfZ5mQrBOPCm2svdfFU":["ba7f3fcfcc4c433c2df96eb4e10f8ab00b6237f16c6d5dc0e3610e2f50d4dfcc.jpg",100,160,200,{"bytes":79618}],"https://lh3.googleusercontent.com/d/13BIjjWxaRNoHMPkwQVV5Ctm9QBB8ihIr":["352da4a365b6e51e5bb8ed39e160b6a70b8668459ea52d054eea256a1e7b9feb.jpg",100,160,200,{"bytes":95144}],"https://lh3.googleusercontent.com/d/1aa0HB_ZqGN9_L5_vvZPfip7UBy5k9Rbv":["f10d664059bfda8650d452b7726123960ac0e199f6aeec7db3cf28f4890dccc1.jpg",100,160,200,{"bytes":29249}],"https://lh3.googleusercontent.com/d/1YemfqQJXoWdoMBkMkwqBMm0hMyZkfVsu":["75bf1b1d3fd4e0702dbce646231cbab868e609039a63610b68794658d9a2aae5.jpg",100,160,200,{"bytes":80787}],"https://lh3.googleusercontent.com/d/1Hjq14fYan13FJgCkzYo2nlcbm1RhclMw":["402e88792104ce39147dcf7fe7f31ee15a22068de34f0e1551b5bd39b6a9f809.jpg",100,160,200,{"bytes":83394}],"https://lh3.googleusercontent.com/d/1GuAlP3BNpT4mAeIeW9DR5BMRjE-F87PN":["5e35138aeb053124d353fbdaeec2fbdb6d1160ae77c88e382d5fa6fcbb50bf41.jpg",100,160,200,{"bytes":94959}],"https://lh3.googleusercontent.com/d/1sfDMiKrCEj2gRQU_KoLuPpViVhaewnTj":["db1bf949ba9a14cb44e177956b2011f56d9ca4a6aa165a150d6d8b00cf3c258b.jpg",100,160,200,{"bytes":97816}],"https://lh3.googleusercontent.com/d/1lOiZzuRCaFxF5uKFlWS0IETgFfiOlLIp":["d048c3f170bdf08bea25a6cc3de80d379e47ad2b4c7a333c4675fe9028919486.jpg",100,160,200,{"bytes":95381}],"https://lh3.googleusercontent.com/d/1TIWr2J9R6FYxHJcoVw32d54NL1_yV_sy":["ea4f379e5d65315948f1e81b424d3e14ce79614428ad89b80bf7fd5f152ae162.jpg",100,160,200,{"bytes":100457}],"https://lh3.googleusercontent.com/d/14YyG43nDuKWIAFmAtn5c30gqR1rlpNdh":["56bb3ad74eb4c043760e20b2c3bd83575872414b7f3754a1bc171dfd9e326445.jpg",100,160,200,{"bytes":96740}],"https://lh3.googleusercontent.com/d/1P6YbpCfMC9cb_alUpmmwA6_5oD0JUxPd":["61f082d38bbac1cd1c28d6a60d8c4d3add7c1e8792b4c01ccf3e93a212c893b1.jpg",100,160,200,{"bytes":113964}],"https://lh3.googleusercontent.com/d/1Pp1eeb_rLqIGcoFGOnDWV25GsOed_CXX":["a429101576b1a2d4484ad7422c5f4634761c206bafc28bf1882c32fb201a10cb.jpg",100,160,200,{"bytes":132577}],"https://lh3.googleusercontent.com/d/1FUOUzf8E0vnFixbFIlDrzSV21X5gWob-":["a25ea205ef1f6b23818cc8bae6bb66ea4471fdaafbd4263c004f9c1a268d8672.jpg",100,160,200,{"bytes":65993}],"https://lh3.googleusercontent.com/d/1XuOhBIlG43FMR_RyHRwNax1jl9uKiKrC":["060688b79008d55b69357a3614937d70ebc14d024002981b64610bdafd7cd488.jpg",100,160,200,{"bytes":85108}],"https://lh3.googleusercontent.com/d/1ET6_-cw0G03w-tTbWRsSQEA-5vis42Ld":["b71f797b303b6a8d5cb4963ef334496b03db1c468239bbc31f21c82562e72714.jpg",100,160,200,{"bytes":72258}],"https://lh3.googleusercontent.com/d/1NmsEVDwebSP-2NlvssIQZZaFRKoC9M7n":["9848a1ddff2a3f812746c0ccf3ab8c6ce3053a0408fd0404473229ecd3904c2c.jpg",100,160,200,{"bytes":66258}],"https://lh3.googleusercontent.com/d/1oiYi79Jkf1q5xoa4ra5s_-pi3vNAQRok":["be335f03582c2ac0e7aa15872aeb6946d47e631f7ecfd5466f17f9e9d2169e65.jpg",100,160,200,{"bytes":119198}],"https://lh3.googleusercontent.com/d/1jpvmBDI31qXsPaJS6MmMeaa0d689dn3L":["526f682c1658d89fccec8cd09265506ca909d40b8d7b3ccb379e2f731d0af1e5.jpg",100,160,200,{"bytes":128105}],"https://lh3.googleusercontent.com/d/10bOmqQ1B0t3hadxs9qsLX3KrNaXLj7W_":["a4d0c9e5907f97f52b4e75a78afa5459a326d57d14bfa35df11c4ecdabaa21f2.jpg",100,160,200,{"bytes":177415}],"https://lh3.googleusercontent.com/d/1sKd0eWcJs9oykkTiJji7YS6TVIvpBd2l":["923dbc7a7f3740cfee9db490881d2dc4cb1dfda40188b64338dac91427664401.jpg",100,160,200,{"bytes":105797}],"https://lh3.googleusercontent.com/d/1umztRyRpx3uZXOIdABakmTM4bDqtDNBS":["a113fc74674d659a3385722d6130ee53c9f0963a360f2407a96708df40605ea2.jpg",100,160,200,{"bytes":119403}],"https://lh3.googleusercontent.com/d/1NoTt3nJspIRH6FtKVnQ8A7cjySqdw7oE":["b34fcba580601cdd1fc243b65407a5b72f5c075f00c7225b6f16c5f5bd1de3c7.jpg",100,160,200,{"bytes":112306}],"https://lh3.googleusercontent.com/d/1m-YC1QOr0q8kGgN8EsTrQ0D_dFsYD7PL":["c49ba1981995a076053c013f86b10ff159571425dc5c8f15c2418ffda5d8a8b4.jpg",100,160,200,{"bytes":132702}],"https://lh3.googleusercontent.com/d/1gIFSHgz03FqjdG0KgJ--02fAgIrLzlzt":["8075f631525690d5f98bc26155cf94635c48495e3695a8a37b109be5c4d3fa86.jpg",100,160,200,{"bytes":68371}],"https://lh3.googleusercontent.com/d/1h_OXV38LZa4IoMbnFtXtNb94ZB_nBnpX":["d2f41f9c448c3f435cd178b8ab8c7887b64449c3d1ccc586b7959fd869fefb22.jpg",100,160,200,{"bytes":119126}],"https://lh3.googleusercontent.com/d/19BVvZqkeyzc5KP12hIwmGyv8QfV4qfV1":["46848269ab0893d8a81cfeae044e4ef1b3396323b48b78385d676051554a3058.jpg",100,160,200,{"bytes":102816}],"https://lh3.googleusercontent.com/d/1o04fr2YbdFXr8rXx1l7ajk0Lr51Oajbu":["17e4ba893abf384bc06ed655fd3fb2391402dc38adeb33938ff40a4b419de90a.jpg",100,160,200,{"bytes":324844}],"https://lh3.googleusercontent.com/d/1nJ7uTbwQNNqemUCnQuhyO8Fz9GYh2Cuk":["33272451715fe1b276fceab0c088fc91f4bd583865d85d9f248941ad71de715c.jpg",100,160,200,{"bytes":188067}],"https://lh3.googleusercontent.com/d/1XoMYJfhIu1ke2IMI0pjHYqYHIf3CXT1W":["674aa5dc2a3a3d4de2d2276a66d1716e7c4cfb2ba6e5a0cf90099ca9a66c0887.jpg",100,160,200,{"bytes":124511}],"https://lh3.googleusercontent.com/d/1Rf5_yd36qK-xhUnaooX_5WjoReDoeJIu":["946f15a5422025eb1a0b791a61fe8adf9973f08975d723aa66f3cff74722891d.jpg",100,160,200,{"bytes":126358}],"https://lh3.googleusercontent.com/d/1Xpz2A3ZaNkmM7aUQqG8oH1pLID11Yf5E":["89fb1ffaac16b1486be217b7c009491bd173a78717b9f83cca98fa32eae7c518.jpg",100,160,200,{"bytes":131647}],"https://lh3.googleusercontent.com/d/1cjRdQdieMUmtygAHigdGN1eW2AiZMQzt":["872befb2e9a680a7a6007fb7a72d6e0d69940e3e14397d22fb0750cd76f923b7.jpg",100,160,200,{"bytes":91640}],"https://lh3.googleusercontent.com/d/1eojmcZUJyqOzAgVVLYFFmw1nF7ZCwZJh":["41f6eb2b62ca5f6b1e08cd6eecfaccac485bf3a437d78f2c0525b4da0cd2b2ce.jpg",100,160,200,{"bytes":112728}],"https://lh3.googleusercontent.com/d/1QVXYCfvt_FE0p3kJF9I9pn_cKTl5JhWB":["2a037fb1559cc35e4368946624b8e17ba6ef49b5ba5685c619583eee93346449.jpg",100,160,200,{"bytes":113920}],"https://lh3.googleusercontent.com/d/1Eo7Js6xENC6jUX0pRkrG9vYzg58C2U2h":["a21280b5f3e4542c9c8b336355cb469326182ed91f22be9ee911f6918771e229.jpg",100,160,200,{"bytes":125103}],"https://lh3.googleusercontent.com/d/1nR-kRxFjLQNXkyLRwyFR_xEHeeKLhxMA":["a21280b5f3e4542c9c8b336355cb469326182ed91f22be9ee911f6918771e229.jpg",100,160,200,{"bytes":125103}],"https://lh3.googleusercontent.com/d/1aJP48BfF4s1k7NLWAA2v3BHDAIACyKTL":["52e4ef317019d3a5843b6b7ecb3624aa540b55a3d485720c1d225be3ac8508ef.jpg",100,160,200,{"bytes":142532}],"https://lh3.googleusercontent.com/d/1rXJUNx675wFxtNnCAtmqlfP_A7rrzMAA":["62204bb60e896638af0a8ac5b0d0685bed5f063b012f92f8227c5a88fd9b8b3c.jpg",100,160,200,{"bytes":123216}],"https://lh3.googleusercontent.com/d/17O2R63ITZwYMzkXZ0P9DMXnbqp0Hc_1Y":["072bd3c37d6c0785252697254ebab8bc4c216d43cf5e15bea9b143a570d08fe0.jpg",100,160,200,{"bytes":203078}],"https://lh3.googleusercontent.com/d/1wVRN6xEQ5NeuZUC1raPf_IQn1i-UeWm1":["58e449b1c875e405d6d415d3aeb70f1fbd4a2f62f089bba01db1b3db6720896a.jpg",100,160,200,{"bytes":163747}],"https://lh3.googleusercontent.com/d/1gTqak_5o2tARdqq-efyfdbZBN2Vf1olj":["24621ea356ecb0575f9c8559089cc5568f7464fe13130bdf7f2563096a932780.jpg",100,160,200,{"bytes":158282}],"https://lh3.googleusercontent.com/d/1kMTxx6lnpI4Fco4fhXS2fKnnd7Cj2aLA":["de0b3cbc2e7e97e5d49b04e45a136585080e1f98b3f1dc08fc1b72fc1fc398e5.jpg",100,160,200,{"bytes":132554}],"https://lh3.googleusercontent.com/d/1l2d4WXvwmAhMBVYiE2MH74WFuBeMBnph":["0e8f3d6e387cd19232f8c2038ac2b9e0b4d72ab33b83363c31f687010829a03e.jpg",100,160,200,{"bytes":107564}],"https://lh3.googleusercontent.com/d/1GTpIue6I_rAQ-U2FwrnZ4qDIWseVFNTr":["bb4505e5c1fc3b1bb3ad2a4f0f6ba68b15559fa6cd6aa0340855cf736f2b8012.jpg",100,160,200,{"bytes":120961}],"https://lh3.googleusercontent.com/d/1NxXmmLL5QqXJ08Z-IQMwzthi1O-VeSr0":["6d131310d9c2a493c108736d1ba478f7c6f85aac071dac86e61760e0472bf6ff.jpg",100,160,200,{"bytes":124649}],"https://lh3.googleusercontent.com/d/1d_A-QHgiMnJ__UixPCztZFb4w4gsD-YQ":["68b321be76b79d9ef2bba9f25cab749edbb40f5ba9ba23e5b0043529e2e91f28.jpg",100,160,200,{"bytes":171085}],"https://lh3.googleusercontent.com/d/1o1m-TWEeTnTbGYWiUNnN5Ju6bDlcoz8q":["219b5a5dac7a1fb53bdaafc527e5bdd2750f94eeafa0c8acdd1d0c06d901fe0a.jpg",100,160,200,{"bytes":143982}],"https://lh3.googleusercontent.com/d/1CANl-uREWXh34xfLX1_V6XwfWXXIKKo1":["c7d275b376e60c570a1daa003b302a3dc2843a6fb52731d567b46890ad8f6723.jpg",100,160,200,{"bytes":123571}],"https://lh3.googleusercontent.com/d/1AMOsjmQfuwPqagt-v7R2dC0vET2Jigv6":["299dad9a5176a18cb176b83bdf2893d0d5f127be7df136458f51aac75e95d4a0.jpg",100,160,200,{"bytes":229561}],"https://lh3.googleusercontent.com/d/1jf1QdhftyZISrndHB4KuN9FBI-_iO2Ol":["429e9e0e72d74c35d5d59b069f7037391173f231ad703fb9086256996e1725ad.jpg",100,160,200,{"bytes":142776}],"https://lh3.googleusercontent.com/d/1FkcKJeM5O8pFFc_NYPs7FzsxjbUwQtZX":["5840e081a4628c7b21e69c5c6fc3a26a15873c2b10a39c823d570cfbf2931e4a.jpg",100,160,200,{"bytes":107313}],"https://lh3.googleusercontent.com/d/1seWuAM4CRKVq1KhHZqOdntsA4h2AZQL-":["4a20d8669d1a22f197fe5c82bf4f5997188086a4b48c457ca8910385aed68d21.jpg",100,160,200,{"bytes":189952}],"https://lh3.googleusercontent.com/d/1vloSdP2QSWdxv81f1zRGJComerQrp37W":["38538525936ac6fb8ba3a9702919491b958f12b1c3dd88759986f2d4d88e4521.jpg",100,160,200,{"bytes":189618}],"https://lh3.googleusercontent.com/d/1KrJ3bmpJ2DGeemnnPp73X6nf160s1S_1":["dcfae432f595e2d45f7329dcfa3dc4d73b49b8e0d63c49235fbe0412dc454e40.jpg",100,160,200,{"bytes":127918}],"https://lh3.googleusercontent.com/d/1ZA76IuWLdT2nQW1aB-LKFfSKpjc8fydT":["c8ef48bfe2e379f5912b251ae88cb80170490a10131427291083b7f9ed280b47.jpg",100,160,200,{"bytes":183388}],"https://lh3.googleusercontent.com/d/1p4j7Ko0pcWMQWR6e9DU9_UOBzH3ec07x":["d6af4d41e8fb94f1c27ff01e7452b71b53a062e0f81608e072cea26ab7fe337c.jpg",100,160,200,{"bytes":98407}],"https://lh3.googleusercontent.com/d/1B4XMZ5xePu-E4C6x3CdusOhc4fumi_SW":["f351a404334acbcc9ad529624cf730addcc88e462f5d41d69730106efe1258dc.jpg",100,160,200,{"bytes":197978}],"https://lh3.googleusercontent.com/d/19f3Aw-F17K6ZuExibB3aCwyYRaovWYLF":["ebe1272ff9415b9fced33979c8fd6eddec3a1bdf9804e57d2038a995e6624013.jpg",100,160,200,{"bytes":80915}],"https://lh3.googleusercontent.com/d/1wkxIWgRezdkl93T9njeD1aTtlE2GM17t":["11c560fc6937316ac5f336c204beba830f204f6371882b3901a389718dacd78c.jpg",100,160,200,{"bytes":78256}],"https://lh3.googleusercontent.com/d/1nYZujv8xBQgU2zRcRq7_ddXgKC5erBcl":["0260e90244ffa054f02d2aec62391839127f229774dcc3fb478a8fe0e4da64ad.jpg",100,160,200,{"bytes":138632}],"https://lh3.googleusercontent.com/d/1Pxi4EFosJyYM3zG0qnINL-b_Cj-tczTK":["ec798008025c550bb8e7ff2b5cd4c5b5f1dd73ce979a56d07cb674d553fe0f43.jpg",100,160,200,{"bytes":74534}],"https://lh3.googleusercontent.com/d/1vfXi4VslzHGDsXDletkEfsPYL9iPPih1":["42fe8c3278de27ef5626d49ebb223ff4e0b35896784c532011e1e40b0ab91e25.jpg",100,160,200,{"bytes":223587}],"https://lh3.googleusercontent.com/d/1zRyQ9mgUo0jRQ93LZvQGrizLKu9ampTp":["42640300620317fb9dc6d0a0e2f6f3f6e2474802b44bee40cde7ed1b55c8a13b.jpg",100,160,200,{"bytes":94044}],"https://lh3.googleusercontent.com/d/1gfSBz9B35YkS6HQPGM97Q_9fGiSG5-kP":["5d5e074949361b1c18e1c300deb6312d8ba301ffbcbf49f58191715ec8257378.jpg",100,160,200,{"bytes":113737}],"https://lh3.googleusercontent.com/d/1z6B4tiCQ7BFDqSu-MMhfxXwdogTOWA2S":["30113cad29739e374e1b544cda80ec57d73e0ef48f30d567949569675c23d17d.jpg",100,160,200,{"bytes":97810}],"https://lh3.googleusercontent.com/d/16q8UFwv0Wnd13Xa54mqXU6EItjm5UNFt":["842ec6911fda5b6733f44f7359ba5b6e2c32ccc61da5efac50bccdf3a87834ba.jpg",100,160,200,{"bytes":82326}],"https://lh3.googleusercontent.com/d/1IKvXiiJyKUQmNWG0wPMQMho_MqtPlRwZ":["fca1e47d244e17ec02be579fa6712f2732233b6cd84d937a52abf8f1423f4f60.jpg",100,160,200,{"bytes":105161}],"https://lh3.googleusercontent.com/d/1dLToyVfrdAtHC0DjNqd7XYCKuqsCK34Y":["e0f3ad0ce2bef0385b32d47cf6f9f556542ee4f0927c5dcf76d54f15960ab014.jpg",100,160,200,{"bytes":115303}],"https://lh3.googleusercontent.com/d/1sXmucVWiYKE3uvUSSCd4X2fugmF7vmDW":["45f152eacfa9727ca9f9bed924ea04c0eafb7f89c6743d582cdad2a233742fe1.jpg",100,160,200,{"bytes":81234}],"https://lh3.googleusercontent.com/d/1gg1FHAiG08uv3kJDu2Y-6Cc1Acc50m4j":["44c428f12f7310cc72205b397994316d21be2031bf458149add815693ece66f8.jpg",100,160,200,{"bytes":85018}],"https://lh3.googleusercontent.com/d/1M38zBWEIubv8JNrQvXLG8Bxj-UsQq8UU":["9b9a95a27150d7fc4a364b1d961cbb9fba8112fd8f91e2ef5b701c13e3036f02.jpg",100,160,200,{"bytes":66544}],"https://lh3.googleusercontent.com/d/1sFuLVUB-MrFthXBGqoZ7LPxH53aESob9":["6b0390875d86a87ef0488512e6269257af5159988f0b6099bfe7f1ab2d7ce0a2.jpg",100,160,200,{"bytes":83678}],"https://lh3.googleusercontent.com/d/1hbVoUiAQVE__iBES-Qkxiv3ijuXcDWee":["b8d173ed4d1ee975e75783cf50363215b9c7c3e545196d824e616ed1c1f1f0a5.jpg",100,160,200,{"bytes":87511}],"https://lh3.googleusercontent.com/d/1myQkRuq-dHKVGDJFwM-WsreXgEJdNobN":["9c667e57d1ab71f90ea0832f3cc9d495f2d21d32202b454a1e9a63dcc39b101c.jpg",100,160,200,{"bytes":83252}],"https://lh3.googleusercontent.com/d/1qRM8punzFCsPq2ZCYZNk8bgmPPhQqMZH":["706142ccfa482d904f9bffd6c93def02f6a8ffdc29967dc44ea4d9a662ebd190.jpg",100,160,200,{"bytes":110801}],"https://lh3.googleusercontent.com/d/1eFmvJqBk5cX4kmjdbq5NDRvNDEO9-UlW":["a92322a47fd0ae2af830300f4c30c44dba7d8f450a3333c6d5703bbac8077e3b.jpg",100,160,200,{"bytes":198292}],"https://lh3.googleusercontent.com/d/1bI7FjWf2HpUKBdWCGxUvEAMckwvAdoSB":["76213b78cb4c37ab6353d13b0d2a5e1b00a362b1439f5c7bd6a69ea3c01446ad.jpg",100,160,200,{"bytes":231129}],"https://lh3.googleusercontent.com/d/1UWy_Skldwv-bZ_T3UJCbduHn6qq8JRRq":["2004900b8b633795670a442a8a4cdfd552b7dd2e85b83786eae724d2a9f34147.jpg",100,160,200,{"bytes":202892}],"https://lh3.googleusercontent.com/d/1TOLBKdpLdkTvbHLA7wlOM-qSTerI-fdx":["1b222f5e8262b4bdf8b4f9504e803ae051c5878bceac47911214ac6a76bfc987.jpg",100,160,200,{"bytes":96989}],"https://lh3.googleusercontent.com/d/1BOTDefLEyfgI_o0O_9RJvDJp8hXEOIHY":["3eaac8447498401b336021b675cbb0e4ac0221a0821b7de5032441021cf49dfb.jpg",100,160,200,{"bytes":211230}],"https://lh3.googleusercontent.com/d/1VS6_k7mpTSJ_-wx-nQCq-Dw7UHBeMNqe":["b0cc7bfb0b11db54356ad17aaa6cf5d4458cce8d8aea948f0bbb12b794e36911.jpg",100,160,200,{"bytes":139645}],"https://lh3.googleusercontent.com/d/1YzY9rqtdpZCkWquP_KZhvpyGMn7XwQ4N":["2d0c2301e5dd0f5dae29d9dea9a167320bee9390d2861b26f2575fa4f8d7ce54.jpg",100,160,200,{"bytes":136918}],"https://lh3.googleusercontent.com/d/12gXdvJY5pDQz2YnBINBBwrslHkUGoFwP":["6258de9bdc21db614622d0950d972757f23a16d3e20502afbd56b293f6311cb6.jpg",100,160,200,{"bytes":134047}],"https://lh3.googleusercontent.com/d/1zqDMkxl1fu_NbyzH77V_zTj1g1-640tQ":["52a1f13fa2159a970c88e0dd0d5fb24144833467ae773cee8ea2a14d6b0e09d4.jpg",100,160,200,{"bytes":104872}],"https://lh3.googleusercontent.com/d/1PG9nsU_5jR9Y-4ka_b16c-RgsSEKYz5w":["ed34183a4a3d63424e9a7b0cf0b9b1ed7b61dd22af5da6918cdaa438d0c122d7.jpg",100,160,200,{"bytes":106058}],"https://lh3.googleusercontent.com/d/1PcSGOZnv3um85VeLRLVk78pFS2yObNjd":["f53f46d1262ac5e8175a0438d7bbeba2caa1e3d60329ca40f37c28a4c1469bc8.jpg",100,160,200,{"bytes":205051}],"https://lh3.googleusercontent.com/d/1Rp31VcPrXHVq8MCfGYcrNL6GBkmZ3hzg":["1de26c38f830586bebd313559528f92138d2694fe9c0366a787b6e8a925e75c7.jpg",100,160,200,{"bytes":107640}],"https://lh3.googleusercontent.com/d/110pMUTzs5fp0RdPWkfWyP-qBNXtZvMKS":["3f89414781df5688dd06ed84ce0cb89f0ee73b5d0ec6115e8cf2c61ab0cdd4b8.jpg",100,160,200,{"bytes":112572}],"https://lh3.googleusercontent.com/d/1yBtEMSig81iAGVV4QLbZrSE3xqdUVZQU":["70e7e1683432feb89e1392a3596d5bbff964d39c03d976f8ef905fa2c4a0bce6.jpg",100,160,200,{"bytes":108916}],"https://lh3.googleusercontent.com/d/1ViPLhpL0p13rvu-LwPQ0O0NVAXqs9sOZ":["f38da30bb84eaf3b6f25e6139479aa8768f30ca7c4557869b8bf4f408f1d35d6.jpg",100,160,200,{"bytes":122383}],"https://lh3.googleusercontent.com/d/1WIVLZRdYceSVmJXZrNUYKqTYWM8Qrt7r":["faed9d181b4096fe9ec41c57f715edeb2c2e168012296b4735b70cacd380050d.jpg",100,160,200,{"bytes":77524}],"https://lh3.googleusercontent.com/d/1KVL6-GMWOJ-McZyXF_4Q1_Yp--CLQZ8z":["6a9d15b623ab69aaeae7faee8e32e3fd6f0c65d70a3321681eef3eb1dc40ca13.jpg",100,160,200,{"bytes":108619}],"https://lh3.googleusercontent.com/d/15wn9rYLdzCItURJNsL6hrSjBK0NGo27S":["05596e049fd935d504304d48699e6864cbe5fc3c61bc8493049ace4b660e5766.jpg",100,160,200,{"bytes":110721}],"https://lh3.googleusercontent.com/d/1rncMDk1GbV7_zQ3EnfUjnjgAk2DT9B0y":["9c71b013021e564cb55b76e5f38f377289d566866c71bbd6d099343e4de260ae.jpg",100,160,200,{"bytes":131212}],"https://lh3.googleusercontent.com/d/1XsqI-rawekPfTNcfP3L6O-La8suzK0Bs":["520a493402c45ce10e2e8c546fbfa54fa5b7959fd8cda214b5ca23ba57681a71.jpg",100,160,200,{"bytes":91747}],"https://lh3.googleusercontent.com/d/1sRqQ6DTV_eIzVqH2vBCHk3-_zVh5hx2o":["3cf6342878ec5d1d87dc2ae5d6fb46e756061a049b69a04be5227f22da96f241.jpg",100,160,200,{"bytes":92785}],"https://lh3.googleusercontent.com/d/1qza4H0EltzYInvDxtIT8iKexf9gCF5bu":["07e234aa5148f453e813b6c701183f6c5664f6f727d677b4a101e11edacbb013.jpg",100,160,200,{"bytes":99222}],"https://lh3.googleusercontent.com/d/1C3viR5GqQI0xzzMQ9WZNOVJgFKXfybNh":["c6b6799ff80a0b8b514fc604a8159c9621acd6cb601a9504edbe874df30298df.jpg",100,160,200,{"bytes":93500}],"https://lh3.googleusercontent.com/d/1vccWMq2HcFYEs8xHmtHYxCBHTOdjk-ZQ":["a02d3621575468c9500cd575efcae88e829fcec251c7e62fc84fe5cb57828e13.jpg",100,160,200,{"bytes":118706}],"https://lh3.googleusercontent.com/d/1_QtkMxMAVyRFk3j9le1i-EDw9nfTUU3m":["6c8a3ed22a5aceab0fbaef95983edba2e0b8c87dcc97705b51d88196bcbd746a.jpg",100,160,200,{"bytes":81019}],"https://lh3.googleusercontent.com/d/19zgSc_EaJ01-45eUOKDp-MSqunaxYOFa":["ff2df76d7695d8cb62b8d21ceef19dedc5cec51761d209f299168240fe162611.jpg",100,160,200,{"bytes":236481}],"https://lh3.googleusercontent.com/d/1aPj14xEppM2IVZZ11QzuzFsyxI82HjZx":["5dfa745973997dade1768528aacf49750be4cf7a6e898a64eb50cbfbc4a821e3.jpg",100,160,200,{"bytes":184956}],"https://lh3.googleusercontent.com/d/17ITU69yzrLlOzp8ZA79WszDgnKQUdoP-":["c559080cdb7a8c03b4e8abc2ad6fc3d2cdc6c8ce7747b7c7264c8e706e13c0f9.jpg",100,160,200,{"bytes":94749}],"https://lh3.googleusercontent.com/d/1EEEVLnnlDn0JeJTKgP8MBffjQgRyWhIz":["5215ec6892060771ddc3b15ddbf683d061f520cc52b14eba776ee8f2615ada04.jpg",100,160,200,{"bytes":47567}],"https://lh3.googleusercontent.com/d/1S_DwR0ZO8PvRVhbB9ucfHsqTCTXYkv2i":["124d45912453ba85467bc0c18e0558602d3a67a11f959c5c6a272ba192642524.jpg",100,160,200,{"bytes":178450}],"https://lh3.googleusercontent.com/d/1FFWoygS2YiszevDC0OH35PMv7qgw5QXn":["7f9f8c1215caf954c882fc4b0f37e62123993b62ddba47962ab54a497dddf236.jpg",100,160,200,{"bytes":62134}],"https://lh3.googleusercontent.com/d/1oMn3ROvctbmi5C9MXgZv7MdovuWAJPR7":["4a0266838f7ed3606373d18f62858ce74643fb197ed093051542379c7d2275d5.jpg",100,160,200,{"bytes":205176}],"https://lh3.googleusercontent.com/d/1P-DeWq9h-VL4QuF1373B5R7BJxKsGDTV":["ae0ab2abd90d5f6cb9c168803790342aaeba34220196e702ac57905a3536e38e.jpg",100,160,200,{"bytes":132202}],"https://lh3.googleusercontent.com/d/1HSME9OmSgJfq6_pvu0GWySK7jIRLym5j":["698ff911fd2d32b6d6dc74c54f1013f0d1beb2a0a233a6e676cb3208faa22f42.jpg",100,160,200,{"bytes":111876}],"https://lh3.googleusercontent.com/d/1Knx_n78DkkEkEK0hP0s6myXQuqAbRGvG":["24185e13c3bf2e9293328bcdf21c1ccdf665ebb3c0531baf5014af2d30376dae.jpg",100,160,200,{"bytes":115187}],"https://lh3.googleusercontent.com/d/1OLAAKYd5qDPZ2Xe1-2FQWIX-BHclG9RT":["db6465b4c67523bedc3b39687beb5932827be037503d4d0910c5d729c97326eb.jpg",100,160,200,{"bytes":185740}],"https://lh3.googleusercontent.com/d/1mfhIpgrRgLbVlCE1hB55eIuW9r_eP0R2":["b6f5a7a568cebd28fac79d0bc7c859c50c5d5c0eb97a6e4f51657aa544285129.jpg",100,160,200,{"bytes":116919}],"https://lh3.googleusercontent.com/d/1v8LIEW6fJEuMa2KF-IHm2vpiKdhkn3Xe":["1cc3c557f633902d085fa2fc94a967bd24c00c01a5a74a88160625784a4e2a6d.jpg",100,160,200,{"bytes":169385}],"https://lh3.googleusercontent.com/d/1wcN6PVkBBEbV4cT6OJssb-PGt4CHQ1HH":["cd1d451d6a0ab6744be4036b80f4e0f79fb5513cd04d51a8eab9f16995f0b356.jpg",100,160,200,{"bytes":58917}],"https://lh3.googleusercontent.com/d/1dG56EWjMy3z1VbaXx9R1_Pp-qX-At0i_":["f02f1e6e53daef53ad366dea40e39a19cbd7685a82d18a89662bb3b10c16da88.jpg",100,160,200,{"bytes":99217}],"https://lh3.googleusercontent.com/d/1RHO90moMUDcQf8GDULMjHMDKFT1jLbSe":["fec36f7572702c3a2a0bbe13b23871b28e07dff63e27a19cbc6999e2f6f0aa06.jpg",100,160,200,{"bytes":68089}],"https://lh3.googleusercontent.com/d/15TqUfE1ZhcCmgzGUdMyzG-g4LDBul_E9":["4dc3c8749736136c3f62ac0fa52847e1a3db7aa9391236eaf14f1c256f629539.jpg",100,160,200,{"bytes":72153}],"https://lh3.googleusercontent.com/d/18vcbdlDzUAW0UWWNCYmURGWvAPmJ-Gtb":["2a06554b75b7f905a1d4c58e3109442cdab92a99af7963852d904f545dde69ee.jpg",100,160,200,{"bytes":90885}]};

function galleryFile(key) {
  const match = /=(s0|w(100|160|200)-rw)(?=\?|$)/.exec(key);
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
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c0f15"><title>Skull Store — Offline</title></head><body style="margin:0;background:#07090d;color:#f1f3f5;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px"><main><h1 style="font-size:18px;margin:0 0 8px;color:#65edc1">Skull Store</h1><p style="margin:0;color:#adb5bd">Sem conexão no momento. Tente novamente em instantes.</p></main></body></html>',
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
        const retry=res.headers.get('Retry-After');
        const ate=retry && !/^\d+$/.test(retry) ? Date.parse(retry) : Date.now()+Number(retry)*1000;
        pauseUntil=Math.max(pauseUntil,Date.now()+15000,ate || 0);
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

async function refreshVisibleImages(client, {urls, desde, sincronizar, versions, capas = [], reutilizadas = [], miniaturas = [], originalGaleria, inicioOriginal = 0}) {
  // A página verifica document.hidden antes de postar. O estado do WindowClient
  // pode estar atrasado na troca de aba e descartar a única atualização.
  if (!client) return;
  const now = Date.now();
  const since = Number.isFinite(desde) && desde > 0 ? Math.min(desde,now) : now-400;
  const family = sincronizar && isProductImageUrl(sincronizar) ? revisionKey(imageKey(sincronizar)) : null;
  const covers = new Set(!family ? capas : []);
  const keys = new Set(urls.filter(isProductImageUrl).map(imageKey)
    .filter(key => !family || revisionKey(key) === family));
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
      if (outdated || (!faixa && (imageRequests.has(key) ||
          (!miniaturaPublicada && (family ? !image : !first && lastAttempt < since))))) {
        image = await updateImage(cache, key, image, true, outdated);
      }
      const version = image?.headers.get('x-sw-image-version');
      if (keys.has(key) && version && version !== versions?.[key] && version !== batch.sent.get(key))
        client.postMessage({ type: 'PRODUCT_IMAGE_VERSION', key, version });
    }));
    await maintainImages(cache);
  } finally {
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
      for (const largura of [960,800,640,480,360,200,160,100]) {
        const previa = await cache.match(key.replace(/=s0(?=\?|$)/,'=w'+largura+'-rw'));
        if (previa) return previa;
      }
    }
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
