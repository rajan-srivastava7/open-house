"use client";

import { TriangleRight, Bed, Bath, FileText, Plus, Eye, Share2, MoreVertical, Play, Pencil, Edit, ArrowDown, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatAddress, formatPrice } from "@/lib/helpers";

export const ListingOverviewSection = ({
    address,
    price,
    squareFt,
    bedrooms,
    baths,
    mls,
    yearBuilt,
    description,
    isAgent = false,
    isOpenHouseView = false,
    listingStatus,
    onStatusChange,
    isSold,
    // Handlers
    onShare,
    onAddOpenHouse,
    onEditDetails,
    onOpenHouseShare,
    onMenuAction,
}) => {

    return (
        <div className={`py-8 ${isAgent ? "border-0 shadow-none" : ""}`}>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold leading-tight">{formatAddress(address)}</h1>
                    <p className="text-sm text-muted-foreground leading-tight">{formatAddress(address, "last")}</p>
                </div>

                {isAgent && (
                    <div className="flex items-center gap-2 mt-4 sm:mt-0">
                        
                        {!isOpenHouseView && onShare && listingStatus === 'for-sale' && (
                            <Button variant="icon" onClick={onShare} className="bg-transparent shadow-none">
                                <Share2 />
                            </Button>
                        )}

                        {!isOpenHouseView &&
                            <Button variant="icon" className="bg-transparent shadow-none" onClick={onEditDetails}>
                                <Edit />
                            </Button>
                        }

                        {isOpenHouseView && (
                            <div className="flex items-center gap-2">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="lg" className=" capitalize first-letter tracking-wide bg-white " disabled={isSold}>
                                            {listingStatus}
                                            <ChevronDown />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem disabled>Open House</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onStatusChange('sold')}>Sold</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                <Button className="bg-transparent shadow-none hover:text-gray-600 hover:bg-transparent" size="icon" onClick={onOpenHouseShare} title="Share">
                                    <Share2 />
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button className="bg-transparent shadow-none hover:text-gray-600 hover:bg-transparent" size="icon">
                                            <MoreVertical />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onMenuAction('edit')}>Edit Open House</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onMenuAction('cancel')} className="text-red-600">Cancel Open House</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="my-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="text-3xl font-bold leading-tight">{formatPrice(price)}</div>
                {!isOpenHouseView && onAddOpenHouse && listingStatus === 'for-sale' && (
                    <Button
                        variant="default"
                        size="lg"
                        onClick={onAddOpenHouse}
                        className="font-semibold"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Open House
                    </Button>
                )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-lg sm:text-base text-gray-800">
                <div className="flex gap-2 items-center">
                    <TriangleRight className="w-4 h-4" /> {squareFt?.toLocaleString()} Sqft
                </div>
                <div className="flex gap-2 items-center">
                    <Bed className="w-4 h-4" /> {bedrooms} Bed
                </div>
                <div className="flex gap-2 items-center">
                    <Bath className="w-4 h-4" /> {baths} Bath
                </div>

                {isAgent && (
                    <>
                        {mls && <span className="font-medium">MLS# {mls}</span>}
                        {yearBuilt && <span className="font-medium">Built in {yearBuilt}</span>}
                    </>
                )}
            </div>

            {description && (
                <div className="mt-3 text-sm leading-6 text-gray-800">
                    <p className="whitespace-pre-line">{description}</p>
                </div>
            )}
        </div>
    );
};