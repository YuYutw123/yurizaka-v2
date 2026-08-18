/* eslint-disable @typescript-eslint/no-explicit-any */
import { visit } from "unist-util-visit";
import type { Node } from "unist";
// Minimal local types to avoid depending on external mdast-util-directive types
type ContainerDirective = { name?: string; attributes?: any };
type LeafDirective = { name?: string; attributes?: any };

interface MutableNode extends Node {
    type: string;
    name: string;
    data?: {
        hName?: string;
        hProperties?: any & { title?: string }; 
    }
}

type DirectiveNode = ContainerDirective | LeafDirective;
type MdastNode = Node | DirectiveNode;

export default function remarkDropdown() {
    return (tree: Node) => {
        visit(tree, ["containerDirective", "leafDirective"], (node: MdastNode) => {
            
            const directiveNode = node as DirectiveNode;

            if (directiveNode.name !== "dropdown" && directiveNode.name !== "details") {
                return;
            }

            const mutableNode = node as MutableNode; 

            const title = directiveNode.attributes?.title; 

            const data = mutableNode.data || {};
            data.hName = "details";
            data.hProperties = {
                title: title || "Details"
            };
            
            mutableNode.data = data;
        });
    };
}