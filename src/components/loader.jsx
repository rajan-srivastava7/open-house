"use client";
import React from "react";
import Image from "next/image";

const Loader = () => {
    return (
        <div className="flex flex-col gap-4 w-full items-center justify-center">
            <div className="relative w-24 h-24 flex items-center justify-center">
                <div className="w-10 h-10 animate-pulse-slow">
                    <Image
                        width={20}
                        height={20}
                        src="/logo.png"
                        alt="Logo"
                        className="object-contain w-full h-full"
                        priority
                    />
                </div>
            </div>
        </div>
    );
};

export default Loader;
