/**
 * `/probability/lessons/:id` 是 `/probability/lesson/:id` 的别名路由，渲染同一份课程页面。
 * 静态导出（output: "export"）不支持 next.config 的 redirects，因此直接复用页面模块。
 */
export { default, generateMetadata, generateStaticParams } from "../../lesson/[id]/page";
