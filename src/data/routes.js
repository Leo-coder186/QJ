// 上海特色骑行主题路线与沿线点位（坐标为 GCJ-02，经高德接口校验）
export const themedRoutes = [
  {
    id: 'culture',
    name: '文艺博览线',
    tag: '文艺',
    emoji: '🎨',
    color: '#2563eb',
    desc: '串联文化馆、艺术馆、博物馆与历史建筑，一场梧桐树下的城市人文漫游。',
    estMinutes: 30,
    points: [
      { id: 'wk', name: '武康大楼', cat: '优秀历史建筑', lng: 121.4405, lat: 31.2047 },
      { id: 'lib', name: '上海图书馆', cat: '文化馆', lng: 121.4388, lat: 31.2055 },
      { id: 'bajin', name: '巴金故居', cat: '名人故居', lng: 121.4415, lat: 31.207 },
      { id: 'theatre', name: '上海话剧艺术中心', cat: '艺术馆', lng: 121.4465, lat: 31.215 },
      { id: 'church', name: '徐家汇天主教堂', cat: '教堂', lng: 121.4377, lat: 31.1912 }
    ]
  },
  {
    id: 'shop',
    name: '宝藏小店线',
    tag: '小店',
    emoji: '🛍️',
    color: '#eb5757',
    desc: '穿过特色小铺、网红首店与生活体验区，一路逛吃、一路骑行。',
    estMinutes: 15,
    points: [
      { id: 'cafe', name: '武康路网红咖啡', cat: '咖啡', lng: 121.442, lat: 31.206 },
      { id: 'anfu', name: '安福路买手店', cat: '买手店', lng: 121.445, lat: 31.212 },
      { id: 'wuyuan', name: '五原路杂货铺', cat: '杂货铺', lng: 121.438, lat: 31.209 },
      { id: 'dessert', name: '建国西路甜品店', cat: '甜品', lng: 121.447, lat: 31.201 }
    ]
  },
  {
    id: 'red',
    name: '红色记忆线',
    tag: '红色记忆',
    emoji: '🔴',
    color: '#dc2626',
    desc: '串联一大、二大会址与革命旧址，重温上海红色记忆与峥嵘岁月。',
    estMinutes: 35,
    points: [
      { id: 'yida', name: '中共一大会址纪念馆', cat: '红色地标', lng: 121.475811, lat: 31.221655 },
      { id: 'erda', name: '中共二大会址纪念馆', cat: '红色地标', lng: 121.466693, lat: 31.224193 },
      { id: 'tuan', name: '团中央机关旧址纪念馆', cat: '红色地标', lng: 121.468151, lat: 31.220489 },
      { id: 'sun', name: '孙中山故居纪念馆', cat: '名人故居', lng: 121.467744, lat: 31.216109 },
      { id: 'zhou', name: '周公馆(中共代表团驻沪办事处)', cat: '红色地标', lng: 121.46848, lat: 31.214194 }
    ]
  },
  {
    id: 'family',
    name: '亲子时光线',
    tag: '亲子',
    emoji: '👨‍👩‍👧',
    color: '#f59e0b',
    desc: '串联城市公园与绿地，轻松骑行，适合全家出游的亲子时光。',
    estMinutes: 70,
    points: [
      { id: 'zhongshan', name: '中山公园', cat: '公园', lng: 121.419034, lat: 31.221611 },
      { id: 'changfeng', name: '长风公园', cat: '公园', lng: 121.400804, lat: 31.224607 },
      { id: 'jingan', name: '静安雕塑公园', cat: '公园', lng: 121.463871, lat: 31.234819 },
      { id: 'daning', name: '大宁灵石公园', cat: '公园', lng: 121.443097, lat: 31.275776 }
    ]
  }
]

// 全部点位（附带所属路线信息，供地图统一渲染）
export const allPoi = themedRoutes.flatMap(r =>
  r.points.map(p => ({ ...p, routeId: r.id, routeName: r.name, color: r.color }))
)

export const interestOptions = [
  { value: 'culture', label: '文艺', emoji: '🎨' },
  { value: 'nature', label: '自然', emoji: '🌿' },
  { value: 'shop', label: '小店', emoji: '🛍️' }
]
