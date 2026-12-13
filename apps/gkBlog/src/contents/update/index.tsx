import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { GitHubIcon, ReactIcon } from "@/components/Icons";
import { SectionButton } from "@/components/sections/SectionButton";
import SectionContent from "@/components/sections/SectionContent";
import AppWindow from "@/components/wireframes/AppWindow";
import GitHubWireframe from "@/components/wireframes/GitHub";

import Contents from "@/contents/update/Contents.mdx";

function UpdateContents() {
  const [currentState, setCurrentState] = useState<"nextjsblog" | "github">(
    "nextjsblog"
  );
  return (
    <div className={clsx("content-wrapper mdx-contents")}>
      <SectionContent>
        <div className={clsx("flex", "lg:gap-12")}>
          <div className={clsx("hidden flex-1 flex-col gap-3 pt-8", "lg:flex")}>
            <div className={clsx("flex flex-col gap-3")}>
              <SectionButton
                title="预览"
                icon={<ReactIcon className={clsx("my-2 h-16 w-16")} />}
                description="本网站属于当前项目"
                active={currentState === "nextjsblog"}
                onClick={() => setCurrentState("nextjsblog")}
              />
              <SectionButton
                title="在 GitHub 上可用"
                icon={<GitHubIcon className={clsx("my-2 h-16 w-16")} />}
                description="使用 MIT 许可证访问 GitHub 仓库"
                active={currentState === "github"}
                onClick={() => setCurrentState("github")}
              />
            </div>
          </div>
          <div className={clsx("w-full", "lg:w-auto")}>
            <div>
              <div className={clsx("w-full", "lg:h-[400px] lg:w-[600px]")}>
                <AppWindow
                  type="browser"
                  browserTabs={[
                    {
                      icon: <ReactIcon className="h-4 w-4" />,
                      title: "首页预览",
                      isActive: currentState === "nextjsblog",
                      onClick: () => setCurrentState("nextjsblog"), // 添加 onClick 事件
                    },
                    {
                      icon: <GitHubIcon className="h-4 w-4" />,
                      title: "HB Blog - GitHub",
                      isActive: currentState === "github",
                      onClick: () => setCurrentState("github"), // 添加 onClick 事件
                    },
                  ]}
                >
                  {currentState === "github" && (
                    <a href="https://github.com/wangyyyqw/HB-blog">
                      <GitHubWireframe
                        author="wangyyyqw"
                        license="MIT"
                        repository="HB-blog"
                        description="一个现代化的 Next.js 个人网站模板，旨在展示个人作品和经历，结合简洁设计与流畅的用户体验。"
                      />
                    </a>
                  )}
                  {currentState === "nextjsblog" && (
                    <Link href="/">
                      <Image
                        src="/assets/images/coverImage.jpg"
                        width={1200}
                        height={630}
                        alt="返回首页"
                      />
                    </Link>
                  )}
                </AppWindow>
              </div>
            </div>
          </div>
        </div>
      </SectionContent>
      <Contents />
    </div>
  );
}

export default UpdateContents;
