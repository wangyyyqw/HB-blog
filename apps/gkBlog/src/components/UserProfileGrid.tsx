import Image from "next/image";
import { useState } from "react";

import { CheckCircleIcon, HeartIcon } from "@/components/Icons";

interface UserProfileProps {
  publisherId?: string;
  username: string;
  score: number;
  date: string;
}

const PAGE_SIZE = 9;

/** 金额标签统一样式：灰底白字，不按金额区分颜色 */
const SCORE_STYLE = {
  bg: "var(--color-text-muted)",
  color: "var(--color-paper)",
};

function formatDate(dateString: string) {
  const datePart = dateString.split(" ")[0].replace(/\./g, "-");
  const [year = datePart, month = "", day = ""] = datePart.split("-");

  return {
    display: [year, month, day].filter(Boolean).join("."),
    year,
    monthDay: month && day ? `${month}.${day}` : "",
  };
}

function maskUsername(name: string) {
  if (!name) {
    return "匿名支持者";
  }
  if (name.length <= 1) {
    return name;
  }
  return `${name.slice(0, 1)}${"*".repeat(Math.min(name.length - 1, 3))}`;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      className="border px-3.5 py-3"
      style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-bg-tertiary)" }}
    >
      <div
        className="text-[10px] font-semibold tracking-[0.16em] uppercase"
        style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
      >
        {label}
      </div>
      <div
        className="mt-1.5 font-display text-lg font-bold"
        style={{ color: "var(--color-text-primary)" }}
      >
        {value}
      </div>
    </div>
  );
}

function UserProfileCard({
  publisherId = "",
  username,
  score,
  date,
  index,
}: UserProfileProps & { index: number }) {
  const formattedDate = formatDate(date);

  return (
    <article
      className="group border p-2.5 transition-colors hover:border-[var(--color-accent)]"
      style={{
        borderColor: "var(--color-border)",
        backgroundColor: "transparent",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div
            className="text-[10px] font-semibold tracking-[0.18em] uppercase"
            style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
          >
            Sponsor {String(index + 1).padStart(2, "0")}
          </div>
          <div
            className="mt-1 truncate font-display text-sm font-bold"
            style={{ color: "var(--color-text-primary)" }}
          >
            {publisherId ? username : maskUsername(username)}
          </div>
        </div>
        <span
          className="inline-flex shrink-0 justify-center px-2 py-0.5 text-[11px] font-bold tabular-nums"
          style={{
            minWidth: "3rem",
            backgroundColor: SCORE_STYLE.bg,
            color: SCORE_STYLE.color,
            fontFamily: "var(--font-label)",
          }}
        >
          ¥ {score}
        </span>
      </div>

      <div className="mt-1.5 flex items-end justify-between gap-2">
        <div
          className="font-serif text-[12px]"
          style={{ color: "var(--color-text-tertiary)" }}
        >
          感谢你的支持
        </div>
        <div
          className="text-right text-[10px] font-medium"
          style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
        >
          <div>{formattedDate.year}</div>
          {formattedDate.monthDay && <div>{formattedDate.monthDay}</div>}
        </div>
      </div>
    </article>
  );
}

function UserProfileGrid({ users }: { users: UserProfileProps[] }) {
  const [showQRCode, setShowQRCode] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  if (!users.length && process.env.NEXT_PUBLIC_ENABLE_DONATIONS !== "1") return null;

  const totalScore = users.reduce((acc, user) => acc + user.score, 0);
  const latestSupport =
    users.length > 0 ? formatDate(users[0].date).display : "持续更新中";

  const totalPages = Math.ceil(users.length / PAGE_SIZE);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedUsers = users.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <div className="not-prose">
      <div className={process.env.NEXT_PUBLIC_ENABLE_DONATIONS === "1" ? "grid gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]" : "grid gap-3"}>
        <section
          className="border p-4"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-bg-elevated)",
          }}
        >
          <div className="flex flex-col gap-3">
            <div>
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.15em]"
                style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
              >
                Sponsor Wall
              </span>
              <p
                className="mt-1.5 font-display text-lg font-bold leading-snug tracking-[-0.02em]"
                style={{ color: "var(--color-text-primary)" }}
              >
                每一份支持，都在延长这个站点持续更新的时间。
              </p>
              <p
                className="mt-1.5 font-serif text-sm leading-relaxed"
                style={{ color: "var(--color-text-tertiary)" }}
              >
                这些赞助会直接用于内容整理、排版打磨、资源维护与站点日常开销。
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard label="支持人数" value={users.length} />
              <StatCard label="累计金额" value={`¥ ${totalScore.toFixed(2)}`} />
              <StatCard label="最近一次" value={latestSupport} />
            </div>
          </div>
        </section>

        {process.env.NEXT_PUBLIC_ENABLE_DONATIONS === "1" && (
          <section
            className="border p-4"
            style={{
              borderColor: "var(--color-border)",
              backgroundColor: "var(--color-bg-elevated)",
            }}
          >
            <div className="flex items-start gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center border"
                style={{
                  borderColor: "var(--color-border)",
                  color: "var(--color-ink)",
                }}
              >
                <HeartIcon className="h-4 w-4" />
              </div>
              <div>
                <div
                  className="font-display text-base font-bold"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  也想支持一下
                </div>
                <p
                  className="mt-1 font-serif text-sm leading-relaxed"
                  style={{ color: "var(--color-text-tertiary)" }}
                >
                  微信和支付宝都可以，金额随意。心意比数字更重要。
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowQRCode((prev) => !prev)}
              className="btn btn--outline btn--sm mt-2.5 w-full"
            >
              {showQRCode ? (
                <CheckCircleIcon className="h-4 w-4" />
              ) : (
                <HeartIcon className="h-4 w-4" />
              )}
              {showQRCode ? "先收起来" : "展开支持二维码"}
            </button>

            {showQRCode && (
              <div className="mt-0.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center">
                    <Image
                      src="/assets/images/qrcode/wechat.jpg"
                      alt="微信收款码"
                      width={160}
                      height={160}
                      className="mx-auto h-auto w-full max-w-[10rem] block"
                    />
                    <div
                      className="mt-0.5 text-[13px] font-medium sm:text-sm"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      微信
                    </div>
                  </div>
                  <div className="text-center">
                    <Image
                      src="/assets/images/qrcode/alipay.jpg"
                      alt="支付宝收款码"
                      width={160}
                      height={160}
                      className="mx-auto h-auto w-full max-w-[10rem] block"
                    />
                    <div
                      className="mt-0.5 text-[13px] font-medium sm:text-sm"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      支付宝
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* 赞助者列表：一行 3 个，每页 10 人 */}
      <div className="mt-3 grid grid-cols-3 gap-3 sm:gap-4">
        {paginatedUsers.map((user, index) => (
          <UserProfileCard
            key={user.publisherId ?? `${user.username}-${user.date}`}
            publisherId={user.publisherId}
            username={user.username}
            score={user.score}
            date={user.date}
            index={startIndex + index}
          />
        ))}
      </div>

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="btn btn--outline btn--sm"
            style={{ opacity: currentPage === 1 ? 0.4 : 1, cursor: currentPage === 1 ? "not-allowed" : "pointer" }}
          >
            上一页
          </button>
          <span
            className="text-sm font-medium"
            style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-label)" }}
          >
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="btn btn--outline btn--sm"
            style={{ opacity: currentPage === totalPages ? 0.4 : 1, cursor: currentPage === totalPages ? "not-allowed" : "pointer" }}
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}

export default UserProfileGrid;
