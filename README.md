# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## 摄影栏目维护

- 原图保存在网站项目以外；GitHub 只同步 `public/images/photography/` 内的网页展示版。
- 每张照片使用 `img-编号-thumb.webp`（长边 900 像素）和 `img-编号-large.webp`（长边 2400 像素），保持原始比例。
- 在 `src/data/photos.ts` 中填写对应编号、标题、画面描述和缩略图宽高，即可出现在相册中。
- 图片导出时应用正确方向、转换到 sRGB，并移除拍摄元数据。保留原图，不覆盖原始文件。
- 首批 IMG_7571 来自 CR3 内嵌的 6000 × 4000 JPEG 预览，旋转为竖幅后导出；未对 RAW 进行重新调色。
- 修改后运行 `npm run build` 检查，再通过现有 GitHub 发布流程更新线上网站。

## 按地区自动整理摄影相册

新流程请阅读 [照片投递说明](photo-inbox/README.md)。照片放入 `photo-inbox/国家/城市/`；运行构建或双击 `准备照片发布.cmd` 自动压缩与更新清单，之后通过现有 GitHub 发布流程上线。网站相册唯一数据源为 `src/data/generated/albums.json`，旧的 `src/data/photos.ts` 仅保留作历史参考，不再参与页面。

地图采用 Natural Earth 公共领域陆地轮廓，数据来自 https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson ，许可：https://www.naturalearthdata.com/about/terms-of-use/ 。使用等距圆柱投影裁取亚洲范围。中国区域叠加省级轮廓和省名，数据来源为阿里云 DataV GeoAtlas：https://datav.aliyun.com/portal/school/atlas/area_selector ，本地数据文件为 `src/data/china-provinces.json`，下载地址：https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json 。省界和地图光点共用同一投影，省级图层不拦截相册点击。摄影首页只保留地图入口；没有地区坐标时保留相册页面，不展示地图标记，不虚构旅行足迹。

验证增量处理：`node --test scripts/sync-photos.test.mjs`。
