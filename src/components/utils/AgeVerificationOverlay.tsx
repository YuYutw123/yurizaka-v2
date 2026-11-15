"use client";

import Button from "@/components/ui/Button";
import React, { useEffect, useState } from 'react';
import { ageVerification as text } from '@/lib/strings';

export default function AgeVerificationOverlay() {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const verified = localStorage.getItem('age-verified');
        if (!verified) {
            setIsVisible(true);
        }
    }, []);

    const handleConfirm = () => {
        localStorage.setItem('age-verified', 'true');
        setIsVisible(false);
    };

    const handleCancel = () => {
        alert(text.cancelAlert);
        window.location.href = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    };

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-[#fff6fb] p-8 md:p-12 rounded-2xl border border-[#f3d5e4] shadow-2xl max-w-lg w-full text-center">
                <h2 className="text-3xl font-bold text-pink-700 mb-4">
                    {text.title}
                </h2>

                <p className="text-[#6b5462] text-lg mb-6 leading-relaxed">
                    {text.descPrefix}
                    <strong className="text-pink-600">{text.descHighlight}</strong>
                    {text.descSuffix}
                    <br />
                    {text.descSub}
                </p>

                <div className="space-y-4">
                    <Button
                        variant="primary"
                        size="md"
                        fullWidth
                        className="py-3! text-base!"
                        onClick={handleConfirm}
                    >
                        {text.confirm}
                    </Button>

                    <Button
                        size="md"
                        fullWidth
                        className="py-3! text-base!"
                        onClick={handleCancel}
                    >
                        {text.cancel}
                    </Button>
                </div>

                <p className="text-xs text-[#a48a99] mt-6">
                    {text.hint}
                </p>
            </div>
        </div>
    );
}
