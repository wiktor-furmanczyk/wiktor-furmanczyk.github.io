---
layout: default
title: Wiktor Furmańczyk – VeltoWeb 作品集
description: 从 2019 年起，我一直在 IT 和电商领域工作。我为客户部署价格监测系统，排查系统对接问题，还借助 AI 开发自己的应用和自动化工具。
permalink: /zh/
lang: zh-CN
body_class: home-page
image: /assets/images/veltoweb-social-2026-10-26.png
image_alt: VeltoWeb：解决技术问题并改进工作流程
---

{% assign studio = site.data.studio.zh %}
{% include workstation.html language="zh" %}

{% include gallery.html language="zh" section_id="projects" %}

<section class="expertise-strip section-shell" aria-label="我的工作领域">
  <div>{% include portfolio-icon.html name='mobile' %}移动应用</div>
  <div>{% include portfolio-icon.html name='desktop' %}桌面应用</div>
  <div>{% include portfolio-icon.html name='extension' %}Chrome 扩展程序</div>
  <div>{% include portfolio-icon.html name='web' %}网页工具</div>
  <div>{% include portfolio-icon.html name='automation' %}自动化</div>
  <div>{% include portfolio-icon.html name='ai' %}AI 集成</div>
</section>

<section id="demo" class="about-section section-shell" aria-labelledby="about-title">
  <div class="about-intro">
    <div>
      <p class="section-kicker">我的工作方式</p>
      <h2 id="about-title">哪些步骤适合<span class="text-gradient">交给应用？</span></h2>
    </div>
    <p>我先找出一件耗时的事，再梳理哪些步骤可以由工具自动完成、哪些信息需要保存，以及哪一步该由我自己决定。下面是我工作中的几个例子。</p>
  </div>
  <div class="about-strengths" aria-label="我的经验领域">
    <div class="about-strength">{% include portfolio-icon.html name='process' %}<h3>客户沟通与预约</h3><p>预约助手负责与客户交谈，并与客户约定服务时间。</p></div>
    <div class="about-strength">{% include portfolio-icon.html name='analysis' %}<h3>查找视频</h3><p>在 YouTube Hunter 中设好主题和筛选条件后，应用会通过 API 搜索视频，帮我挑出值得看的内容。</p></div>
    <div class="about-strength">{% include portfolio-icon.html name='layers' %}<h3>数据与财务</h3><p>我用 Finance Manager 汇总每单业务的成本和收付款记录，查看这单业务赚了多少，以及哪些凭证还需要交给会计。</p></div>
    <div class="about-strength">{% include portfolio-icon.html name='mobile' %}<h3>移动应用</h3><p>在 Android 上，我用自己开发的键盘口述或修改消息。我还在开发另一款应用，用于和说不同语言的人交流。</p></div>
  </div>
  {% include work-demo.html language="zh" %}
</section>

{% include profile.html %}

<section id="experience" class="experience-section section-shell" aria-labelledby="experience-title">
  <div class="section-heading"><div>
    <h2 id="experience-title">我的<span class="text-gradient">职业经历</span></h2>
  </div></div>
  <div class="experience-layout">
    <div class="experience-timeline">
    <ol class="experience-list vertical-track" id="experience-track" aria-labelledby="experience-title">
      <li class="experience-card">
        <span class="experience-period">2026 年 6 月至今</span>
        <span class="experience-mark" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/dealavo.webp' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>Technical Implementation Specialist</h3><p class="experience-company"><a href="https://dealavo.com/" target="_blank" rel="noopener noreferrer">Dealavo</a></p></div>
        <p class="experience-summary">配置价格监测平台的客户账户，分析商品数据源及 XML/JSON 数据，并排查数据获取和商品匹配问题。</p>
      </li>
      <li class="experience-card">
        <span class="experience-period">2025 年 7 月至 2026 年 4 月</span>
        <span class="experience-mark" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/base.png' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>Technical Support Specialist (L2) · API &amp; E-commerce</h3><p class="experience-company"><a href="https://base.com/" target="_blank" rel="noopener noreferrer">Base.com</a></p></div>
        <p class="experience-summary">通过日志及 API 请求和响应诊断电商集成问题，检查数据同步，并将复杂问题提交给开发团队。</p>
      </li>
      <li class="experience-card">
        <span class="experience-period">2023 年 1 月至 2025 年 6 月</span>
        <span class="experience-mark" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/idosell.png' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>Technical Support Specialist · IdoSell</h3><p class="experience-company"><a href="https://www.idosell.com/" target="_blank" rel="noopener noreferrer">IAI</a></p></div>
        <p class="experience-summary">协助客户配置网店、订单、支付、库存及系统集成；排查数据和配置错误，并与专业团队协作。</p>
      </li>
      <li class="experience-card">
        <span class="experience-period">2019 年 10 月至 2022 年 12 月</span>
        <span class="experience-mark" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/home.png' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>IT Support Specialist · E-commerce &amp; Hosting</h3><p class="experience-company"><a href="https://home.pl/" target="_blank" rel="noopener noreferrer">home.pl</a></p></div>
        <p class="experience-summary">帮助客户解决网站、网店、主机、域名、DNS 和邮件问题，并配置服务、SSL 及基础集成。</p>
      </li>
      <li class="experience-card experience-card-secondary">
        <span class="experience-period">2021 年 10 月至 2022 年 8 月</span>
        <span class="experience-mark experience-mark--pair" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/allegro.png' | relative_url }}" alt="" width="18" height="24" loading="lazy"><img src="{{ '/assets/images/experience-logos/shoper.png' | relative_url }}" alt="" width="18" height="24" loading="lazy"></span>
        <div class="experience-role"><h3>自主线上销售</h3><p class="experience-company">Allegro &amp; Shoper</p></div>
        <p class="experience-summary">经营线上销售，配置网店、支付、配送及订单流程，也因此了解卖家的实际需求。</p>
      </li>
      <li class="experience-card experience-card-secondary">
        <span class="experience-period">2024 年 8 月至 11 月</span>
        <span class="experience-mark" aria-hidden="true"><img src="{{ '/assets/images/experience-logos/magento.svg' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>Magento 实习</h3><p class="experience-company">E-commerce</p></div>
        <p class="experience-summary">使用 HTML 和 CSS 修改网店模板的视觉细节，测试变更并与技术团队合作。</p>
      </li>
      <li class="experience-card experience-card-secondary">
        <span class="experience-period">2024 年 12 月至今</span>
        <span class="experience-mark experience-mark--velto" aria-hidden="true"><img src="{{ '/assets/images/favicon.svg' | relative_url }}" alt="" width="32" height="32" loading="lazy"></span>
        <div class="experience-role"><h3>自主工具与自动化项目</h3><p class="experience-company"><a href="https://www.facebook.com/VeltoWeb" target="_blank" rel="noopener noreferrer">VeltoWeb</a></p></div>
        <p class="experience-summary">我会根据任务选择工具的形式。我用桌面应用规划财务，用自己开发的手机键盘编写消息。</p>
      </li>
    </ol>
    {% include experience-toggle.html language="zh" %}
    </div>
    <aside class="experience-contact" aria-label="通过 LinkedIn 联系我">
      <span class="experience-contact-icon" aria-hidden="true">in</span>
      <h3>通过 LinkedIn 联系我</h3>
      <p>如果你的工作需要反复点击相同的页面，或手动抄录数据，欢迎和我聊聊具体情况。</p>
      <a class="button button-primary" href="https://www.linkedin.com/in/wiktorfurmanczyk/" target="_blank" rel="noopener noreferrer">打开个人资料 <span aria-hidden="true">↗</span></a>
      <a class="text-link experience-source experience-source--mobile" href="https://www.linkedin.com/in/wiktorfurmanczyk/details/experience/" target="_blank" rel="noopener noreferrer">在 LinkedIn 查看完整经历 <span aria-hidden="true">↗</span></a>
    </aside>
  </div>
  <a class="text-link experience-source experience-source--desktop" href="https://www.linkedin.com/in/wiktorfurmanczyk/details/experience/" target="_blank" rel="noopener noreferrer">在 LinkedIn 查看完整经历 <span aria-hidden="true">↗</span></a>
</section>

<section id="blog" class="blog-section section-shell" aria-labelledby="blog-title">
  <a class="blog-art" href="https://www.facebook.com/VeltoWeb" target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开 VeltoWeb 的 Facebook 主页">
    <img src="{{ '/assets/images/veltoweb-blog-showcase.webp' | relative_url }}" srcset="{{ '/assets/images/veltoweb-blog-showcase-724.webp' | relative_url }} 724w, {{ '/assets/images/veltoweb-blog-showcase.webp' | relative_url }} 1448w" sizes="(max-width: 760px) 100vw, 720px" alt="显示器上的 VeltoWeb Facebook 主页" loading="lazy" width="1448" height="1086" decoding="async">
  </a>
  <div class="blog-heading">
    <p class="section-kicker">Facebook 上的 VeltoWeb</p>
    <h2 id="blog-title">最近有哪些<span class="text-gradient"> AI 新动态？</span></h2>
  </div>

  <div class="blog-details">
    <p>我会精选值得关注的 AI 新模型、新工具和新功能，尤其关注它们在电商中的实际用途。偶尔我也会分享自己的看法和手头项目的进展。</p>
    <div class="blog-topics" aria-label="Facebook 上的话题">
      <span>{% include portfolio-icon.html name='ai' %}AI 新动态</span>
      <span>{% include portfolio-icon.html name='comment' %}我的看法</span>
      <span>{% include portfolio-icon.html name='layers' %}我的项目</span>
    </div>
  </div>
  <a class="button button-primary blog-cta" href="https://www.facebook.com/VeltoWeb" target="_blank" rel="noopener noreferrer">在 Facebook 访问 VeltoWeb <span aria-hidden="true">↗</span></a>
</section>
