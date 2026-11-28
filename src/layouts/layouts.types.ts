export enum AppLayoutsEnum {
  default = 'default',
  blank = 'blank'
}

export const AppLayoutToFileMap: Record<AppLayoutsEnum, string> = {
  default: 'AppLayoutDefault.vue',
  blank: 'AppLayoutBlank.vue'
}
