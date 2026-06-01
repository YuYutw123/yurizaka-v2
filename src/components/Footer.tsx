import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { site, footer as footerStr } from "@/lib/strings";
// interface FooterProps {
//     viewCount: number | null;
// }

// export default function Footer({ viewCount }: FooterProps) {
export default function Footer() {
    return (
        <footer className="font-notoTC bg-pink-200 text-gray-800 px-6 py-8 text-sm">
            {/* Left：Logo + Title */}
            <div className="max-w-6xl flex flex-col items-center md:items-start mx-auto md:flex-row justify-center md:justify-between gap-6">
                {/* Logo + 名稱 */}
                <div className="font-chenyu flex justify-center md:justify-start drop-shadow-sm">
                    <img src="/logo.png" className="w-[80px] h-full mr-2" alt="Logo" />
                    <div>
                        <h2 className="text-5xl leading-none mb-1">{site.name}</h2>
                        <p className="tracking-widest text-3xl">{site.nameRomaji}</p>
                    </div>
                </div>

                {/* Links */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm text-center md:text-left">
                    <a href="/about" className="hover:underline">
                        {footerStr.about}
                    </a>
                    <a
                        target="_blank"
                        href="https://cart.cashier.ecpay.com.tw/qp/xrJ5"
                        className="hover:underline"
                    >
                        {footerStr.sponsor}
                    </a>
                    <a href="/privacy" className="hover:underline">
                        {footerStr.privacy}
                    </a>
                    <a
                        target="_blank"
                        href="https://forms.gle/Cnab9zdsTgHGkGSy5"
                        className="hover:underline"
                    >
                        {footerStr.supplementForm}
                    </a>
                    <a href="/terms" className="hover:underline">
                        {footerStr.disclaimer}
                    </a>
                    <a
                        target="_blank"
                        href="https://forms.gle/1QGmPSLxo21qX5ue6"
                        className="hover:underline"
                    >
                        {footerStr.feedbackForm}
                    </a>
                </div>
            </div>

            {/* Divider line */}
            <div className="border-t border-gray-700 my-4" />

            {/* Claim */}
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center text-xs text-center md:text-left gap-4">
                <div className="flex flex-col md:flex-row items-center gap-4">
                    <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faEnvelope} className="text-base mt-1" />
                        <a
                            href="mailto:yurisaka0000@gmail.com"
                            className="text-sm hover:underline"
                        >
                            yurizakatw@gmail.com
                        </a>
                    </div>
                </div>
                <p>{footerStr.serviceDescription}</p>
                {/* <TotalViewCounter count={viewCount} /> */}
            </div>
        </footer>
    );
}
