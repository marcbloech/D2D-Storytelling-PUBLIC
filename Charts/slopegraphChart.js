function drawSlopegraph(svgContainer, width, height, data, mode) {
    // Clear the SVG first
    clearSVG(svgContainer);
    
    // Set up dimensions
    const margin = {top: 40, right: 160, bottom: 40, left: 160};
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Create chart group
    const chartG = svgContainer.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // Add title
    chartG.append("text")
        .attr("class", "chart-title")
        .attr("x", chartWidth / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .attr("font-size", "16px")
        .attr("font-weight", "bold")
        .text(mode === 'increasing' ? "Skills with Increasing Demand (2021-2025)" : "Changing Skills Demand (2021-2025)");

    // Determine which skills to show based on mode
    let skillsToShow;
    if (mode === 'increasing') {
        skillsToShow = data.increasing;
    } else { // 'both'
        skillsToShow = [...data.increasing, ...data.decreasing];
    }
    
    // Create scales
    const yScale = d3.scaleLinear()
        .domain([0, d3.max(skillsToShow, d => Math.max(d.prop_2021, d.prop_2025))])
        .range([chartHeight, 0])
        .nice();

    const xScale = d3.scalePoint()
        .domain(['2021', '2025'])
        .range([0, chartWidth]);

    // Add gridlines
    chartG.selectAll(".grid-line")
        .data(yScale.ticks(5))
        .enter()
        .append("line")
        .attr("class", "grid-line")
        .attr("x1", 0)
        .attr("x2", chartWidth)
        .attr("y1", d => yScale(d))
        .attr("y2", d => yScale(d))
        .attr("stroke", "#ddd")
        .attr("stroke-dasharray", "2,2");

    // Add axes
    // Y-axis
    chartG.append("g")
        .attr("class", "y-axis")
        .call(d3.axisLeft(yScale)
            .ticks(5)
            .tickFormat(d => d3.format(".1%")(d)));

    // X-axis (year labels)
    chartG.append("text")
        .attr("class", "year-label")
        .attr("x", xScale('2021'))
        .attr("y", chartHeight + 30)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .text("2021");

    chartG.append("text")
        .attr("class", "year-label")
        .attr("x", xScale('2025'))
        .attr("y", chartHeight + 30)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .text("2025");

    // Draw increasing skills
    const increasingGroup = chartG.append("g")
        .attr("class", "increasing-skills");
        
    // Draw lines for increasing skills
    increasingGroup.selectAll(".skill-line-increasing")
        .data(data.increasing)
        .enter()
        .append("path")
        .attr("class", "skill-line skill-line-increasing")
        .attr("d", d => d3.line()
            .x((v, i) => xScale(i === 0 ? '2021' : '2025'))
            .y(v => yScale(v))
            ([d.prop_2021, d.prop_2025]))
        .attr("stroke", "#2ecc71")
        .attr("stroke-width", 2)
        .attr("fill", "none")
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .attr("opacity", 0.8)
        .delay((d, i) => i * 50);
        
    // Add circles for data points (increasing)
    const years = ['2021', '2025'];
    years.forEach(year => {
        increasingGroup.selectAll(`.dot-increasing-${year}`)
            .data(data.increasing)
            .enter()
            .append("circle")
            .attr("class", `skill-dot dot-increasing-${year}`)
            .attr("cx", xScale(year))
            .attr("cy", d => yScale(d[`prop_${year}`]))
            .attr("r", 4)
            .attr("fill", "#2ecc71")
            .attr("opacity", 0)
            .transition()
            .duration(800)
            .attr("opacity", 0.8)
            .delay((d, i) => i * 50 + 400);
    });
    
    // Sort increasing skills by the change value (descending to get most increased first)
    const sortedIncreasing = [...data.increasing].sort((a, b) => b.change - a.change);
    // Create a set with the top increasing skill
    const mostIncreasedSkill = sortedIncreasing.length > 0 ? sortedIncreasing[0].skill : '';
    const topIncreasingSkills = new Set([mostIncreasedSkill]);
    
    // Add skill labels for increasing skills
    const increasingLabels = increasingGroup.selectAll(".skill-label-increasing")
        .data(data.increasing)
        .enter()
        .append("text")
        .attr("class", "skill-label skill-label-increasing")
        .attr("x", xScale('2025') + 10)
        .attr("y", d => yScale(d.prop_2025))
        .attr("dy", "0.3em")
        .text(d => d.skill)
        .attr("font-size", "11px")
        .attr("fill", "#2ecc71")
        .attr("opacity", 0.9) // Show all labels by setting opacity for all
        .classed("always-visible", true); // Make all labels always visible
    
    // If mode is 'both', also draw decreasing skills
    if (mode === 'both') {
        const decreasingGroup = chartG.append("g")
            .attr("class", "decreasing-skills");
            
        // Draw lines for decreasing skills
        decreasingGroup.selectAll(".skill-line-decreasing")
            .data(data.decreasing)
            .enter()
            .append("path")
            .attr("class", "skill-line skill-line-decreasing")
            .attr("d", d => d3.line()
                .x((v, i) => xScale(i === 0 ? '2021' : '2025'))
                .y(v => yScale(v))
                ([d.prop_2021, d.prop_2025]))
            .attr("stroke", "#e74c3c")
            .attr("stroke-width", 2)
            .attr("fill", "none")
            .attr("opacity", 0)
            .transition()
            .duration(800)
            .attr("opacity", 0.8)
            .delay((d, i) => i * 50);
            
        // Add circles for data points (decreasing)
        years.forEach(year => {
            decreasingGroup.selectAll(`.dot-decreasing-${year}`)
                .data(data.decreasing)
                .enter()
                .append("circle")
                .attr("class", `skill-dot dot-decreasing-${year}`)
                .attr("cx", xScale(year))
                .attr("cy", d => yScale(d[`prop_${year}`]))
                .attr("r", 4)
                .attr("fill", "#e74c3c")
                .attr("opacity", 0)
                .transition()
                .duration(800)
                .attr("opacity", 0.8)
                .delay((d, i) => i * 50 + 400);
        });
        
        // Sort decreasing skills by the change value (ascending to get most decreased first)
        const sortedDecreasing = [...data.decreasing].sort((a, b) => a.change - b.change);
        // Create a set with only the most decreased skill
        const mostDecreasedSkill = sortedDecreasing.length > 0 ? sortedDecreasing[0].skill : '';
        const topDecreasingSkills = new Set([mostDecreasedSkill]);
        
        // Add skill labels for decreasing skills
        const decreasingLabels = decreasingGroup.selectAll(".skill-label-decreasing")
            .data(data.decreasing)
            .enter()
            .append("text")
            .attr("class", "skill-label skill-label-decreasing")
            .attr("x", xScale('2025') + 10)
            .attr("y", d => yScale(d.prop_2025))
            .attr("dy", "0.3em")
            .text(d => d.skill)
            .attr("font-size", "11px")
            .attr("fill", "#e74c3c")
            .attr("opacity", d => d.skill === mostDecreasedSkill ? 0.9 : 0) // Only show the most decreased skill
            .classed("always-visible", d => d.skill === mostDecreasedSkill); // Only the most decreased skill is always visible
    }
    
    // Add tooltip functionality
    const tooltip = d3.select("body").select(".tooltip");
    if (tooltip.empty()) {
        d3.select("body").append("div")
            .attr("class", "tooltip")
            .style("opacity", 0);
    }
    
    // Add interaction for all skill dots
    svgContainer.selectAll(".skill-dot")
        .on("mouseover", function(d) {
            const tooltip = d3.select(".tooltip");
            tooltip.transition().duration(200).style("opacity", 1);
            tooltip.html(`
                <strong>${d.skill}</strong><br/>
                2021: ${(d.prop_2021 * 100).toFixed(1)}%<br/>
                2025: ${(d.prop_2025 * 100).toFixed(1)}%<br/>
                Change: ${(d.change * 100).toFixed(1)}%
            `)
                .style("left", (d3.event.pageX + 10) + "px")
                .style("top", (d3.event.pageY - 28) + "px");
            
            // Highlight the related elements
            const skillName = d.skill;
            svgContainer.selectAll(".skill-line")
                .transition().duration(200)
                .attr("opacity", 0.2);
            svgContainer.selectAll(".skill-dot")
                .transition().duration(200)
                .attr("opacity", 0.2);
                
            // Dim all labels except those that are always visible
            svgContainer.selectAll(".skill-label:not(.always-visible)")
                .transition().duration(200)
                .attr("opacity", 0);
                
            svgContainer.selectAll(".skill-label.always-visible")
                .transition().duration(200)
                .attr("opacity", 0.3);
                
            // Highlight just this skill's elements
            svgContainer.selectAll(".skill-line").filter(function(d) { 
                return d.skill === skillName; 
            })
                .transition().duration(200)
                .attr("opacity", 1)
                .attr("stroke-width", 3);
                
            svgContainer.selectAll(".skill-dot").filter(function(d) { 
                return d.skill === skillName; 
            })
                .transition().duration(200)
                .attr("opacity", 1)
                .attr("r", 6);
                
            // Always show this skill's label on hover
            svgContainer.selectAll(".skill-label").filter(function(d) { 
                return d.skill === skillName; 
            })
                .transition().duration(200)
                .attr("opacity", 1)
                .attr("font-weight", "bold");
        })
        .on("mouseout", function() {
            const tooltip = d3.select(".tooltip");
            tooltip.transition().duration(500).style("opacity", 0);
            
            // Restore all elements
            svgContainer.selectAll(".skill-line")
                .transition().duration(200)
                .attr("opacity", 0.8)
                .attr("stroke-width", 2);
                
            svgContainer.selectAll(".skill-dot")
                .transition().duration(200)
                .attr("opacity", 0.8)
                .attr("r", 4);
                
            // Hide non-top labels again
            svgContainer.selectAll(".skill-label:not(.always-visible)")
                .transition().duration(200)
                .attr("opacity", 0);
                
            // Restore top labels
            svgContainer.selectAll(".skill-label.always-visible")
                .transition().duration(200)
                .attr("opacity", 0.9)
                .attr("font-weight", "normal");
        });
        
    // Add legend
    const legend = chartG.append("g")
        .attr("class", "legend")
        .attr("transform", `translate(${chartWidth - 100}, 0)`);
        
    legend.append("rect")
        .attr("x", 0)
        .attr("y", 0)
        .attr("width", 12)
        .attr("height", 12)
        .attr("fill", "#2ecc71");
        
    legend.append("text")
        .attr("x", 20)
        .attr("y", 10)
        .text("Increasing")
        .attr("font-size", "12px");
        
    if (mode === 'both') {
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 20)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#e74c3c");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 30)
            .text("Decreasing")
            .attr("font-size", "12px");
    }
}